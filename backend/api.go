package main

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"regexp"
	"strings"
	"time"
)

// Invoice is a saved UBL document. PayableMinor is the payable amount in minor units of Currency,
// as computed by the web app's src/tax; this service never does tax or money arithmetic.
type Invoice struct {
	ID           string    `json:"id"`
	Number       string    `json:"number"`
	Kind         string    `json:"kind"`
	Currency     string    `json:"currency"`
	PayableMinor int64     `json:"payableMinor"`
	XML          string    `json:"xml,omitempty"`
	XMLSHA256    string    `json:"xmlSha256"`
	Verdict      *Verdict  `json:"verdict"`
	CreatedAt    time.Time `json:"createdAt"`
}

// Verdict is the official validator's result for the XML whose SHA-256 is XMLSHA256 (rule 6).
type Verdict struct {
	XMLSHA256 string `json:"xmlSha256"`
	Valid     bool   `json:"valid"`
	// Errors counts error-level failures. Lists return only this; a single invoice also has Failures.
	Errors   int       `json:"errors"`
	Failures []Failure `json:"failures,omitempty"`
}

type Failure struct {
	ID       string `json:"id"`
	Severity string `json:"severity"`
	Text     string `json:"text"`
	Location string `json:"location"`
}

type Store interface {
	Ping(ctx context.Context) error
	Create(ctx context.Context, user string, in Invoice) (Invoice, error)
	List(ctx context.Context, user string) ([]Invoice, error)
	Get(ctx context.Context, user, id string) (Invoice, error)
	Delete(ctx context.Context, user, id string) error
	DeleteAll(ctx context.Context, user string) (int64, error)
}

var errNotFound = errors.New("not found")

const (
	maxBody     = 2 << 20 // 2 MiB: a 1 MiB XML document plus JSON escaping
	maxFailures = 500     // a real report has a few dozen; caps what one list or get can return
	maxText     = 2000
	maxSafeInt  = 1<<53 - 1 // Number.MAX_SAFE_INTEGER
)

var (
	currencyRe = regexp.MustCompile(`^[A-Z]{3}$`)
	uuidRe     = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`)
)

type api struct {
	store Store
	// user returns the authenticated user id, or false when the request carries no valid session.
	user func(*http.Request) (string, bool)
}

func (a *api) routes() *http.ServeMux {
	m := http.NewServeMux()
	m.HandleFunc("GET /healthz", a.health)
	m.HandleFunc("GET /v1/invoices", a.authed(a.list))
	m.HandleFunc("POST /v1/invoices", a.authed(a.create))
	m.HandleFunc("GET /v1/invoices/{id}", a.authed(a.get))
	m.HandleFunc("DELETE /v1/invoices/{id}", a.authed(a.remove))
	m.HandleFunc("DELETE /v1/me/data", a.authed(a.removeAll))
	return m
}

func (a *api) authed(h func(http.ResponseWriter, *http.Request, string)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user, ok := a.user(r)
		if !ok {
			writeErr(w, http.StatusUnauthorized, "sign in required")
			return
		}
		h(w, r, user)
	}
}

func (a *api) health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := a.store.Ping(ctx); err != nil {
		slog.Error("health: database unreachable", "err", err)
		writeErr(w, http.StatusServiceUnavailable, "database unreachable")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (a *api) list(w http.ResponseWriter, r *http.Request, user string) {
	out, err := a.store.List(r.Context(), user)
	if err != nil {
		serverErr(w, r, err)
		return
	}
	if out == nil {
		out = []Invoice{}
	}
	writeJSON(w, http.StatusOK, map[string]any{"invoices": out})
}

func (a *api) create(w http.ResponseWriter, r *http.Request, user string) {
	var in Invoice
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&in); err != nil || dec.Decode(&struct{}{}) != io.EOF {
		writeErr(w, http.StatusBadRequest, "body must be exactly one JSON object")
		return
	}
	in.Number = strings.TrimSpace(in.Number)
	switch {
	case in.Number == "" || len(in.Number) > 200:
		writeErr(w, http.StatusUnprocessableEntity, "number is required (at most 200 bytes)")
		return
	case in.Kind != "Invoice" && in.Kind != "CreditNote":
		writeErr(w, http.StatusUnprocessableEntity, "kind must be Invoice or CreditNote")
		return
	case !currencyRe.MatchString(in.Currency):
		writeErr(w, http.StatusUnprocessableEntity, "currency must be an ISO 4217 code")
	case in.PayableMinor > maxSafeInt || in.PayableMinor < -maxSafeInt:
		// Browsers read JSON numbers as float64: larger amounts would display rounded.
		writeErr(w, http.StatusUnprocessableEntity, "payableMinor is out of range")
		return
	case in.XML == "" || len(in.XML) > 1<<20:
		writeErr(w, http.StatusUnprocessableEntity, "xml is required (at most 1 MiB)")
		return
	}
	sum := sha256.Sum256([]byte(in.XML))
	in.XMLSHA256 = hex.EncodeToString(sum[:])
	// Rule 6: never store a verdict next to XML it did not judge.
	if in.Verdict != nil {
		if !strings.EqualFold(in.Verdict.XMLSHA256, in.XMLSHA256) {
			writeErr(w, http.StatusUnprocessableEntity, "verdict belongs to different XML")
			return
		}
		if len(in.Verdict.Failures) > maxFailures {
			writeErr(w, http.StatusUnprocessableEntity, "too many failures in verdict")
			return
		}
		in.Verdict.XMLSHA256, in.Verdict.Errors = in.XMLSHA256, 0
		for i, f := range in.Verdict.Failures {
			if len(f.ID) > 100 || len(f.Severity) > 20 || len(f.Text) > maxText || len(f.Location) > maxText {
				writeErr(w, http.StatusUnprocessableEntity, "verdict failure field too long")
				return
			}
			if f.Severity == "error" {
				in.Verdict.Errors++
			}
			in.Verdict.Failures[i] = f
		}
		if in.Verdict.Failures == nil {
			in.Verdict.Failures = []Failure{}
		}
	}
	in.ID, in.CreatedAt = "", time.Time{}
	out, err := a.store.Create(r.Context(), user, in)
	if err != nil {
		serverErr(w, r, err)
		return
	}
	out.XML = ""
	writeJSON(w, http.StatusCreated, out)
}

func (a *api) get(w http.ResponseWriter, r *http.Request, user string) {
	id := r.PathValue("id")
	if !uuidRe.MatchString(id) {
		writeErr(w, http.StatusNotFound, "not found")
		return
	}
	inv, err := a.store.Get(r.Context(), user, id)
	if errors.Is(err, errNotFound) {
		writeErr(w, http.StatusNotFound, "not found")
		return
	}
	if err != nil {
		serverErr(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, inv)
}

func (a *api) remove(w http.ResponseWriter, r *http.Request, user string) {
	id := r.PathValue("id")
	if !uuidRe.MatchString(id) {
		writeErr(w, http.StatusNotFound, "not found")
		return
	}
	err := a.store.Delete(r.Context(), user, id)
	if errors.Is(err, errNotFound) {
		writeErr(w, http.StatusNotFound, "not found")
		return
	}
	if err != nil {
		serverErr(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *api) removeAll(w http.ResponseWriter, r *http.Request, user string) {
	n, err := a.store.DeleteAll(r.Context(), user)
	if err != nil {
		serverErr(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]int64{"deleted": n})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeErr(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

// serverErr logs the cause (and reports it to Sentry via the logger hook) but never sends it to the client.
func serverErr(w http.ResponseWriter, r *http.Request, err error) {
	reportError(r.Context(), err)
	slog.Error("request failed", "method", r.Method, "path", r.URL.Path, "err", err)
	writeErr(w, http.StatusInternalServerError, "internal error")
}
