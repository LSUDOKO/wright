package main

import (
	"context"
	_ "embed"
	"encoding/json"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed schema.sql
var schema string

// pgStore keeps invoices in Postgres (Neon). Every query is scoped by user_id, so one user
// can never read or delete another user's invoice, even with a guessed id.
type pgStore struct{ db *pgxpool.Pool }

func newPGStore(ctx context.Context, url string) (*pgStore, error) {
	db, err := pgxpool.New(ctx, url)
	if err != nil {
		return nil, err
	}
	if _, err := db.Exec(ctx, schema); err != nil {
		db.Close()
		return nil, err
	}
	return &pgStore{db: db}, nil
}

func (s *pgStore) Ping(ctx context.Context) error { return s.db.Ping(ctx) }

func (s *pgStore) Create(ctx context.Context, user string, in Invoice) (Invoice, error) {
	var failures []byte
	if in.Verdict != nil {
		failures, _ = json.Marshal(in.Verdict.Failures)
	}
	err := s.db.QueryRow(ctx, `
		INSERT INTO invoices (user_id, number, kind, currency, payable_minor, xml, xml_sha256, valid, failures)
		VALUES ($1, $2, $3, $4, $5, $6, decode($7, 'hex'), $8, $9)
		RETURNING id, created_at`,
		user, in.Number, in.Kind, in.Currency, in.PayableMinor, in.XML, in.XMLSHA256,
		validOf(in.Verdict), failures,
	).Scan(&in.ID, &in.CreatedAt)
	return in, err
}

// Lists carry only the error count; the full failure list (and XML) comes with a single Get.
const cols = `id, number, kind, currency, payable_minor, encode(xml_sha256, 'hex'), valid,
	(SELECT count(*) FROM jsonb_array_elements(failures) f WHERE f->>'severity' = 'error')::int, created_at`

func (s *pgStore) List(ctx context.Context, user string) ([]Invoice, error) {
	rows, err := s.db.Query(ctx, `SELECT `+cols+` FROM invoices WHERE user_id = $1 ORDER BY created_at DESC LIMIT 200`, user)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(r pgx.CollectableRow) (Invoice, error) { return scan(r, false) })
}

func (s *pgStore) Get(ctx context.Context, user, id string) (Invoice, error) {
	row := s.db.QueryRow(ctx, `SELECT `+cols+`, xml, failures FROM invoices WHERE user_id = $1 AND id = $2`, user, id)
	inv, err := scan(row, true)
	if errors.Is(err, pgx.ErrNoRows) {
		return inv, errNotFound
	}
	return inv, err
}

func (s *pgStore) Delete(ctx context.Context, user, id string) error {
	tag, err := s.db.Exec(ctx, `DELETE FROM invoices WHERE user_id = $1 AND id = $2`, user, id)
	if err == nil && tag.RowsAffected() == 0 {
		return errNotFound
	}
	return err
}

func (s *pgStore) DeleteAll(ctx context.Context, user string) (int64, error) {
	tag, err := s.db.Exec(ctx, `DELETE FROM invoices WHERE user_id = $1`, user)
	return tag.RowsAffected(), err
}

func scan(r pgx.Row, withXML bool) (Invoice, error) {
	var inv Invoice
	var valid *bool
	var errs *int
	var failures []byte
	dest := []any{&inv.ID, &inv.Number, &inv.Kind, &inv.Currency, &inv.PayableMinor, &inv.XMLSHA256, &valid, &errs, &inv.CreatedAt}
	if withXML {
		dest = append(dest, &inv.XML, &failures)
	}
	if err := r.Scan(dest...); err != nil {
		return inv, err
	}
	if valid != nil {
		inv.Verdict = &Verdict{XMLSHA256: inv.XMLSHA256, Valid: *valid}
		if errs != nil {
			inv.Verdict.Errors = *errs
		}
		if withXML {
			inv.Verdict.Failures = []Failure{}
			_ = json.Unmarshal(failures, &inv.Verdict.Failures)
		}
	}
	return inv, nil
}

func validOf(v *Verdict) *bool {
	if v == nil {
		return nil
	}
	return &v.Valid
}
