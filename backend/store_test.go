package main

import (
	"context"
	"os"
	"testing"
)

// TestPGStore runs against a real Postgres when TEST_DATABASE_URL is set (CI skips it).
func TestPGStore(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL not set")
	}
	ctx := context.Background()
	s, err := newPGStore(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer s.db.Close()
	user, other := "test_"+t.Name(), "test_other_"+t.Name()
	t.Cleanup(func() { s.DeleteAll(ctx, user); s.DeleteAll(ctx, other) })

	in := Invoice{Number: "INV-1", Kind: "Invoice", Currency: "EUR", PayableMinor: 13861, XML: xml, XMLSHA256: hash(xml),
		Verdict: &Verdict{XMLSHA256: hash(xml), Valid: false, Failures: []Failure{{ID: "BR-CO-15", Severity: "error"}}}}
	made, err := s.Create(ctx, user, in)
	if err != nil {
		t.Fatal(err)
	}
	got, err := s.Get(ctx, user, made.ID)
	if err != nil || got.XML != xml || got.XMLSHA256 != hash(xml) || got.Verdict == nil || got.Verdict.Failures[0].ID != "BR-CO-15" {
		t.Fatalf("get = %+v, %v", got, err)
	}
	if _, err := s.Get(ctx, other, made.ID); err != errNotFound {
		t.Fatalf("other user get err = %v", err)
	}
	if err := s.Delete(ctx, other, made.ID); err != errNotFound {
		t.Fatalf("other user delete err = %v", err)
	}
	list, _ := s.List(ctx, user)
	if len(list) != 1 || list[0].XML != "" || list[0].Verdict.Errors != 1 || list[0].Verdict.Failures != nil {
		t.Fatalf("list = %+v", list)
	}
	if n, _ := s.DeleteAll(ctx, user); n != 1 {
		t.Fatalf("deleted %d", n)
	}
}
