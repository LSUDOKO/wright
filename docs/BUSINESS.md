# Who it is for and why it can matter

## The user

Freelancers and small businesses in countries that are making structured e-invoices mandatory
(sources in [research/facts.md](research/facts.md)). They need an invoice that passes the
receiver's checks the first time, and a plain answer when it does not.

## What is different

- **Rule IDs, not "invalid".** Every failure names the official rule and quotes its text.
- **The official rules, twice.** The app runs the official Schematron, and CI checks it against
  the KoSIT reference validator on every change.
- **Free and anonymous to start.** No account is needed to create or check an invoice.

## Possible model (not built)

- Free: create and check invoices in the browser, as today.
- Paid: saved invoices, numbering and customer lists, and sending over Peppol through an access
  point partner.
- For accountants and software vendors: the validation API (`POST /api/validate`) as a service.

None of the paid parts exist yet; see [ROADMAP.md](ROADMAP.md). This is not legal or tax advice.
