package main

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

// memStore is an in-memory Store that enforces the same per-user scoping as pgStore.
type memStore struct {
	rows  map[string]Invoice
	owner map[string]string
	n     int
}

func newMem() *memStore { return &memStore{rows: map[string]Invoice{}, owner: map[string]string{}} }

func (m *memStore) Ping(context.Context) error { return nil }
func (m *memStore) Create(_ context.Context, user string, in Invoice) (Invoice, error) {
	m.n++
	in.ID = fmt.Sprintf("00000000-0000-4000-8000-%012d", m.n)
	in.CreatedAt = time.Now()
	m.rows[in.ID], m.owner[in.ID] = in, user
	return in, nil
}
func (m *memStore) List(_ context.Context, user string) ([]Invoice, error) {
	var out []Invoice
	for id, inv := range m.rows {
		if m.owner[id] == user {
			inv.XML = ""
			if inv.Verdict != nil {
				v := *inv.Verdict
				v.Failures = nil
				inv.Verdict = &v
			}
			out = append(out, inv)
		}
	}
	return out, nil
}
func (m *memStore) Get(_ context.Context, user, id string) (Invoice, error) {
	if inv, ok := m.rows[id]; ok && m.owner[id] == user {
		return inv, nil
	}
	return Invoice{}, errNotFound
}
func (m *memStore) Delete(_ context.Context, user, id string) error {
	if _, ok := m.rows[id]; !ok || m.owner[id] != user {
		return errNotFound
	}
	delete(m.rows, id)
	return nil
}
func (m *memStore) DeleteAll(_ context.Context, user string) (int64, error) {
	var n int64
	for id := range m.rows {
		if m.owner[id] == user {
			delete(m.rows, id)
			n++
		}
	}
	return n, nil
}

// testAPI authenticates with an X-Test-User header in place of a verified Clerk session.
func testAPI() (*api, http.Handler) {
	a := &api{store: newMem(), user: func(r *http.Request) (string, bool) {
		u := r.Header.Get("X-Test-User")
		return u, u != ""
	}}
	return a, a.routes()
}

func do(t *testing.T, h http.Handler, method, path, user, body string) *httptest.ResponseRecorder {
	t.Helper()
	r := httptest.NewRequest(method, path, strings.NewReader(body))
	if user != "" {
		r.Header.Set("X-Test-User", user)
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

const xml = `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"/>`

func hash(s string) string { s2 := sha256.Sum256([]byte(s)); return hex.EncodeToString(s2[:]) }

func body(verdictHash string) string {
	v := "null"
	if verdictHash != "" {
		v = fmt.Sprintf(`{"xmlSha256":%q,"valid":false,"failures":[{"id":"BR-CO-15","severity":"error","text":"t","location":"/Invoice"}]}`, verdictHash)
	}
	return fmt.Sprintf(`{"number":"INV-1","kind":"Invoice","currency":"EUR","payableMinor":13861,"xml":%q,"verdict":%s}`, xml, v)
}

func TestRequiresSignIn(t *testing.T) {
	_, h := testAPI()
	for _, c := range [][2]string{{"GET", "/v1/invoices"}, {"POST", "/v1/invoices"}, {"DELETE", "/v1/me/data"}} {
		if w := do(t, h, c[0], c[1], "", body("")); w.Code != http.StatusUnauthorized {
			t.Errorf("%s %s = %d, want 401", c[0], c[1], w.Code)
		}
	}
}

func TestCreateGetAndOwnership(t *testing.T) {
	_, h := testAPI()
	w := do(t, h, "POST", "/v1/invoices", "alice", body(hash(xml)))
	if w.Code != http.StatusCreated {
		t.Fatalf("create = %d %s", w.Code, w.Body)
	}
	var made Invoice
	_ = json.Unmarshal(w.Body.Bytes(), &made)
	if made.XMLSHA256 != hash(xml) || made.PayableMinor != 13861 || made.Verdict == nil || made.Verdict.Errors != 1 {
		t.Fatalf("unexpected created invoice %+v", made)
	}
	if w := do(t, h, "GET", "/v1/invoices/"+made.ID, "alice", ""); w.Code != http.StatusOK || !strings.Contains(w.Body.String(), "BR-CO-15") {
		t.Fatalf("owner get = %d %s", w.Code, w.Body)
	}
	// Another user gets 404, not 403: a guessed id reveals nothing.
	if w := do(t, h, "GET", "/v1/invoices/"+made.ID, "mallory", ""); w.Code != http.StatusNotFound {
		t.Fatalf("other user get = %d", w.Code)
	}
	if w := do(t, h, "DELETE", "/v1/invoices/"+made.ID, "mallory", ""); w.Code != http.StatusNotFound {
		t.Fatalf("other user delete = %d", w.Code)
	}
	if w := do(t, h, "GET", "/v1/invoices", "mallory", ""); !strings.Contains(w.Body.String(), `"invoices":[]`) {
		t.Fatalf("other user list = %s", w.Body)
	}
	if w := do(t, h, "DELETE", "/v1/invoices/"+made.ID, "alice", ""); w.Code != http.StatusNoContent {
		t.Fatalf("owner delete = %d", w.Code)
	}
}

// Rule 6: a verdict for different XML is refused instead of being stored as this document's.
func TestRejectsVerdictForOtherXML(t *testing.T) {
	_, h := testAPI()
	w := do(t, h, "POST", "/v1/invoices", "alice", body(hash(xml+" ")))
	if w.Code != http.StatusUnprocessableEntity || !strings.Contains(w.Body.String(), "different XML") {
		t.Fatalf("got %d %s", w.Code, w.Body)
	}
}

func TestValidation(t *testing.T) {
	_, h := testAPI()
	for name, b := range map[string]string{
		"float money":   strings.Replace(body(""), "13861", "138.61", 1),
		"bad currency":  strings.Replace(body(""), `"EUR"`, `"eur"`, 1),
		"huge amount":   strings.Replace(body(""), "13861", "9007199254740992", 1),
		"bad kind":      strings.Replace(body(""), `"Invoice"`, `"Receipt"`, 1),
		"empty number":  strings.Replace(body(""), `"INV-1"`, `"  "`, 1),
		"unknown field": strings.Replace(body(""), `{"number"`, `{"userId":"bob","number"`, 1),
		"trailing data": body("") + `{"number":"x"}`,
		"huge verdict":  strings.Replace(body(hash(xml)), `"failures":[`, `"failures":[`+strings.Repeat(`{"id":"x","severity":"error"},`, maxFailures+1), 1),
	} {
		if w := do(t, h, "POST", "/v1/invoices", "alice", b); w.Code < 400 || w.Code >= 500 {
			t.Errorf("%s: got %d, want 4xx", name, w.Code)
		}
	}
}

func TestDeleteMyData(t *testing.T) {
	_, h := testAPI()
	do(t, h, "POST", "/v1/invoices", "alice", body(""))
	do(t, h, "POST", "/v1/invoices", "alice", body(""))
	do(t, h, "POST", "/v1/invoices", "bob", body(""))
	if w := do(t, h, "DELETE", "/v1/me/data", "alice", ""); !strings.Contains(w.Body.String(), `"deleted":2`) {
		t.Fatalf("got %s", w.Body)
	}
	if w := do(t, h, "GET", "/v1/invoices", "bob", ""); !strings.Contains(w.Body.String(), "INV-1") {
		t.Fatalf("bob's invoice was deleted: %s", w.Body)
	}
}
