-- Saved invoices for signed-in users. Applied at startup; every statement is idempotent.
-- Money is an integer count of minor units (cents) of `currency`; never a float (AGENTS.md rule 1).
-- Tax and totals are computed by src/tax in the web app; this service stores them, never recomputes.
CREATE TABLE IF NOT EXISTS invoices (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       text        NOT NULL,            -- Clerk user id (JWT sub)
  number        text        NOT NULL CHECK (length(number) BETWEEN 1 AND 200),
  kind          text        NOT NULL CHECK (kind IN ('Invoice', 'CreditNote')),
  currency      char(3)     NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  payable_minor bigint      NOT NULL,
  xml           text        NOT NULL CHECK (octet_length(xml) <= 1048576),
  xml_sha256    bytea       NOT NULL,
  -- Rule 6: a verdict belongs to the exact XML it judged. Stored only with that XML's hash.
  valid         boolean,
  failures      jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK ((valid IS NULL) = (failures IS NULL))
);
CREATE INDEX IF NOT EXISTS invoices_user_created ON invoices (user_id, created_at DESC);
