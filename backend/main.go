// Command backend is the Invoicewright account API: saved invoices for signed-in users.
// Building, tax and validation stay in the Next.js app (src/ubl, src/tax, src/validate);
// this service stores their results per Clerk user in Postgres (Neon).
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/clerk/clerk-sdk-go/v2"
	clerkhttp "github.com/clerk/clerk-sdk-go/v2/http"
	"github.com/getsentry/sentry-go"
	sentryhttp "github.com/getsentry/sentry-go/http"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	if err := run(); err != nil {
		slog.Error("fatal", "err", err)
		sentry.Flush(2 * time.Second)
		os.Exit(1)
	}
}

func run() error {
	dbURL, clerkKey := os.Getenv("DATABASE_URL"), os.Getenv("CLERK_SECRET_KEY")
	if dbURL == "" || clerkKey == "" {
		return errors.New("DATABASE_URL and CLERK_SECRET_KEY are required")
	}
	if dsn := os.Getenv("SENTRY_DSN"); dsn != "" {
		if err := sentry.Init(sentry.ClientOptions{
			Dsn: dsn, Environment: env("SENTRY_ENVIRONMENT", "development"),
			Release: os.Getenv("SENTRY_RELEASE"), EnableTracing: true, TracesSampleRate: 0.2,
			SendDefaultPII: false,
		}); err != nil {
			return err
		}
		defer sentry.Flush(2 * time.Second)
	}
	clerk.SetKey(clerkKey)

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	store, err := newPGStore(ctx, dbURL)
	if err != nil {
		return err
	}
	defer store.db.Close()

	a := &api{store: store, user: clerkUser}
	var origins []string
	for _, o := range strings.Split(env("ALLOWED_ORIGINS", "http://localhost:3000"), ",") {
		if o = strings.TrimSpace(o); o != "" {
			origins = append(origins, o)
		}
	}
	// Session tokens must come from our own web app (azp), not from another Clerk-backed site.
	auth := clerkhttp.WithHeaderAuthorization(clerkhttp.AuthorizedPartyMatches(origins...))
	handler := sentryhttp.New(sentryhttp.Options{Repanic: false}).Handle(cors(origins, auth(a.routes())))

	srv := &http.Server{
		Addr: ":" + env("PORT", "8080"), Handler: handler,
		ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second,
		WriteTimeout: 15 * time.Second, IdleTimeout: 60 * time.Second,
	}
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdown)
	}()
	slog.Info("listening", "addr", srv.Addr)
	if err := srv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}

// clerkUser reads the user id from the Clerk session verified by the auth middleware.
func clerkUser(r *http.Request) (string, bool) {
	c, ok := clerk.SessionClaimsFromContext(r.Context())
	if !ok || c.Subject == "" {
		return "", false
	}
	return c.Subject, true
}

func cors(origins []string, next http.Handler) http.Handler {
	allowed := map[string]bool{}
	for _, o := range origins {
		allowed[o] = true
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if o := r.Header.Get("Origin"); allowed[o] {
			h := w.Header()
			h.Set("Access-Control-Allow-Origin", o)
			h.Set("Vary", "Origin")
			h.Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			h.Set("Access-Control-Allow-Methods", "GET, POST, DELETE")
			h.Set("Access-Control-Max-Age", "600")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func reportError(ctx context.Context, err error) {
	if hub := sentry.GetHubFromContext(ctx); hub != nil {
		hub.CaptureException(err)
	}
}

func env(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}
