# Invoicewright research facts

Checked on 2026-12-02. Every fact below comes from a page or file that was actually fetched; the source link follows each fact. Anything that could not be confirmed is marked UNCONFIRMED and listed again at the end.

---

## 1. B2B e-invoicing mandates

### Belgium (Peppol, live since 2026-01-01)

- Since 1 January 2026, all Belgian VAT-liable enterprises must use structured electronic invoices with each other. A PDF sent by e-mail or platform is no longer enough. B2C invoices are out of scope, but a business that only sells to consumers must still be able to _receive_ structured invoices. Source: https://einvoice.belgium.be/en/article/structured-electronic-invoices-between-companies-are-compulsory-2026
- Exchange runs over Peppol: "As from 1 January 2026, structured electronic invoices should in theory be exchanged via the Peppol network". A customer cannot force a supplier onto its own portal without written consent. Source: https://einvoice.belgium.be/en/FAQ/general-questions-b2b
- Format: the Royal Decree (published 14 July 2025) makes Peppol BIS (UBL), exchanged over the Peppol network, the default. Opting out is allowed by mutual agreement, as long as the invoice still complies with EN 16931 and its syntax list. This is a secondary source (PwC); the Royal Decree itself was not fetched. Source: https://news.pwc.be/royal-decree-confirms-peppol-as-default-option-for-electronic-invoicing/
- Scope edge cases:
  - The obligation applies to the small-enterprise exemption scheme (turnover of €25,000 or less) and to the special agricultural scheme (at least for receiving).
  - It does NOT apply to non-established VAT-registered persons without a Belgian permanent establishment ("law still being amended").
  - The test is the invoice date: any in-scope invoice issued on or after 2026-01-01 must be structured, whatever the date of the transaction.

  Source: https://einvoice.belgium.be/en/FAQ/general-questions-b2b

- Change since the start: FPS Finance granted a tolerance (no penalties) for the first three months of 2026, for businesses that had taken timely and reasonable steps. Source: https://einvoice.belgium.be/en/news/period-tolerance-during-first-three-months-2026
- That general tolerance has ended. A specific tolerance for self-billing ran until 30 June 2026. Source (NL, 2026-04-07): https://efactuur.belgium.be/nl/news/einde-van-de-algemene-tolerantieperiode-voor-e-facturering
- Next step: near-real-time e-reporting is planned for 2028. It is in the coalition agreement but "has yet to be transposed into Belgian law". Source: https://einvoice.belgium.be/en/FAQ/general-questions-about-e-reporting

### Germany (receive since 2025, issue by 2027/2028)

- Since 1 January 2025, every domestic business must be able to _receive_ an E-Rechnung. There are no exceptions; even Kleinunternehmer must be able to receive, and an e-mail inbox is enough. Source: https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html (FAQ 8 and 12)
- Issuing, transition period:
  - From 2025-01-01 to 2026-12-31, any issuer may send a "sonstige Rechnung" instead. Paper is always allowed; PDF needs the recipient's consent.
  - Issuers with prior-year turnover of €800,000 or less may continue until the end of 2027.
  - Legacy EDI that does not already qualify may be used until the end of 2027.

  So the issue obligation applies in practice from 2027-01-01 (turnover above €800k) and from 2028-01-01 (everyone else). Source: same BMF FAQ (Q11)

- Scope: transactions between _domestic_ businesses (seat, management or a participating permanent establishment in Germany).
  - Out of scope: B2C, and many tax-exempt supplies (§4 Nr. 8–29 UStG).
  - No E-Rechnung needed for: small amounts up to €250 gross, tickets, Kleinunternehmer supplies, and supplies to non-business legal persons.

  Source: same FAQ (Q3, Q4)

- Format: anything that meets EN 16931. XRechnung and ZUGFeRD from 2.0.1 qualify, except the MINIMUM and BASIC-WL profiles. Other formats (such as EDIFACT) can be agreed between the parties if all required data can be extracted. The law prescribes no transmission channel. Peppol is not mentioned. Source: same FAQ (Q7, Q8)
- Validation is "not a direct prerequisite" for tax recognition. Source: same FAQ (Q7)
- Recent change: administrative guidance now spans three BMF letters (15 Oct 2024, 15 Oct 2025, and 15 Oct 2026). Sources: https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html, https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Umsatzsteuer/Umsatzsteuer-Anwendungserlass/2025-10-15-einfuehrung-obligatorische-e-rechnung.pdf?__blob=publicationFile&v=1
- The 2025 letter separates two kinds of error:
  - Format errors: the document becomes a "sonstige Rechnung".
  - Business-rule errors: no VAT effect, unless they breach mandatory invoice details (that case is a content error).

  Source (Deloitte's summary of the letter): https://www.deloitte.com/content/dam/assets-zone2/de/de/docs/services/tax/2025/251015_BMF-Schreiben_E-Rechnung_15.10.2025.pdf

- The content of the 2026-10-15 letter was not read. UNCONFIRMED.

### France (receive and large issuers from Sept 2026, SMEs from Sept 2027)

- From 1 September 2026:
  - All businesses, whatever their size, must be able to _receive_ e-invoices.
  - Large enterprises (GE) and mid-size enterprises (ETI) must _issue_ e-invoices and send e-reporting (transaction and payment data).
- From 1 September 2027, SMEs (PME) and micro-enterprises must issue and send e-reporting.

  Source: https://www.impots.gouv.fr/professionnel/questions/partir-de-quand-suis-je-concerne-par-la-reforme-de-la-facturation

- The reform "est entrée en vigueur le 1er septembre 2026", and the administration is taking a "bienveillance et tolérance" approach during the start phase. Source: https://www.economie.gouv.fr/tout-savoir-sur-la-facturation-electronique-pour-les-entreprises
- Scope: transactions between businesses established in France and liable to VAT. This includes franchise-en-base micro-entrepreneurs, for both sending and receiving. B2C and foreign customers fall under e-reporting, not e-invoicing. Source: same economie.gouv.fr page
- Channel: invoices must go through a state-approved "plateforme agréée", either directly or through a compatible solution. Source: same economie.gouv.fr page; https://www.impots.gouv.fr/facturation-electronique-et-plateformes-agreees
- Formats: these are defined by AFNOR standard XP Z12-012 ("Formats et Profils des messages Factures et Statuts de cycle de vie"); the APIs are in XP Z12-013 and the B2B use cases in XP Z12-014. The page was last modified in late November 2026. Source: https://www.impots.gouv.fr/specifications-externes-b2b
- The exact base syntaxes (UBL / CII / Factur-X) were not seen on a government page: UNCONFIRMED.
- Recent legal basis:
  - Loi n° 2026-103 of 19 Feb 2026 (finances pour 2026), art. 123, amended CGI arts. 289 bis, 289 E, 290 and following.
  - Décret n° 2026-677 and the Arrêté of 27 July 2026 followed.

  Source: https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000054499535

- Peppol: the Peppol BIS schematron accepts the profile IDs `urn:peppol:france:billing:regulated` / `non-regulated`. Source: https://github.com/OpenPEPPOL/peppol-bis-invoice-3/blob/master/rules/sch/PEPPOL-EN16931-UBL.sch
- Whether Peppol is a required channel in France: UNCONFIRMED.

### Poland (KSeF 2.0, own XML format FA(3), not Peppol BIS UBL)

- Receiving through KSeF has been mandatory for everyone since 1 February 2026. Issuing became mandatory on a phased schedule:
  - 1 Feb 2026 for taxpayers with 2024 sales above PLN 200 million (including VAT).
  - 1 Apr 2026 for all others.
  - Taxpayers whose monthly invoiced sales are PLN 10,000 gross or less are exempt until the end of 2026.

  Source: https://ksef.podatki.gov.pl/informacje-ogolne-ksef-20/zakres-obowiazkowego-ksef/

- No penalties apply for KSeF errors during 2026. Source: https://ksef.podatki.gov.pl/wyjasnienia/1-kwietnia-rusza-ii-etap-wdrozenia-krajowego-systemu-e-faktur/
- From 1 Jan 2027, the last group must issue in KSeF: monthly sales of PLN 10k or less, and invoices previously issued from cash registers. Buyers must also quote the KSeF number when paying. Source (16 Nov 2026): https://www.gov.pl/web/kas/ostatni-etap-wdrozenia-ksef-zmiany-od-1-stycznia-2027-r
- Exclusions include taxpayers with no seat or fixed establishment in Poland. Source: https://ksef.podatki.gov.pl/informacje-ogolne-ksef-20/zakres-obowiazkowego-ksef/
- Format: the logical structure FA(3) replaced FA(2) from 1 Feb 2026. Source: https://ksef.podatki.gov.pl/informacje-ogolne-ksef-20/struktura-logiczna-fa-3/
- Date change: the mandatory KSeF start was postponed to 1 Feb 2026 by a statute published as Dz.U. 2024 poz. 852. Source: https://ksef.podatki.gov.pl/wyjasnienia/obowiazkowy-ksef-odroczony-do-1-lutego-2026-r/
- That the previous planned date was 1 July 2024: UNCONFIRMED (not stated on the page fetched).
- Implication for Invoicewright: generating Peppol BIS UBL does not satisfy KSeF.

### EU / Peppol general (ViDA)

- ViDA was adopted on 11 March 2025 as Council Directive (EU) 2025/516. Sources: https://eur-lex.europa.eu/eli/dir/2025/516/oj/eng, https://taxation-customs.ec.europa.eu/news/adoption-vat-digital-age-package-2025-03-11_en
- Since it entered into force (14 April 2025), Member States may introduce mandatory domestic e-invoicing without a derogation. Digital Reporting Requirements for cross-border (intra-EU) B2B start on 1 July 2030. National real-time reporting systems must align by 1 January 2035. Source: https://taxation-customs.ec.europa.eu/taxation/vat/vat-digital-age-vida_en
- Belgium confirms that it no longer needs an Article 395 derogation because of ViDA. Source: https://einvoice.belgium.be/en/FAQ/general-questions-b2b
- Peppol BIS Billing 3.0 is a CIUS of EN 16931: "Any instance documents compliant to this specification will be compliant with the European Standard (EN 16931)". Source: https://docs.peppol.eu/poacc/billing/3.0/bis/
- The current OpenPEPPOL schematron header reads "Last update: 2026 October hotfix 3.0.22". Source: https://github.com/OpenPEPPOL/peppol-bis-invoice-3/blob/master/rules/sch/PEPPOL-EN16931-UBL.sch

---

## 2. saxon-js / xslt3 licence (npm 2.7.0)

- `npm view saxon-js license` and `npm view xslt3 license` both return `SEE LICENSE IN LICENSE.txt`. The latest 2.x version of both is 2.7.0. (Checked with the npm CLI.)
- The packed `saxon-js@2.7.0` and `xslt3@2.7.0` contain an identical `LICENSE.txt` ("Version 1.0, June 2020"). It applies to the npm packages "xslt3" and "saxon-js". Key terms (quoted from the file inside the npm tarballs; read with `npm pack` + `tar`):
  - Copyright belongs to Saxonica Ltd.
  - "Deployment and use. The Software may be copied to any computer where the primary purpose is the execution of the software on that computer, or on connected client computers."
  - "Redistribution in binary form, without modification, is permitted as part of an application that makes use of the Software", on four conditions:
    1. Reproduce the copyright notice and disclaimer in the docs or materials.
    2. No reverse engineering, decompilation or disassembly.
    3. No use of the Saxonica name for endorsement.
    4. "Copying the software to a site whose primary purpose is to make it available to third parties is not permitted without specific prior written permission."
  - Patent-litigation termination clause; AS-IS disclaimer.
- The licence states no fee. Reading: free of charge for a deployed web app, whether run server-side on Node or shipped to the browser as part of the app, provided Invoicewright:
  - ships the package unmodified;
  - adds the Saxonica notice and disclaimer (for example to a THIRD_PARTY_NOTICES file or an /about page);
  - does not re-host SaxonJS as a standalone download.

  This is an interpretation, not legal advice.

- Saxonica confirms SaxonJS "is not open source". Two licences exist: the free Public License (in the SaxonJS documentation) and a paid Subscriber License. Source: https://www.saxonica.com/html/license/terms.html
- SaxonJS 3 (`saxonjs-he`, `xslt3-he`, 3.0.0-beta2) also reports `SEE LICENSE IN LICENSE.txt`. Its text was not read. UNCONFIRMED.
- The documentation page `saxonica.com/saxon-js/documentation2/index.html#!conditions` was not fetched (hash-routed single-page app). The npm LICENSE.txt was used instead.

---

## 3. Validation artefact licences

- **ConnectingEurope/eInvoicing-EN16931**
  - `LICENSE.txt` begins "Licensed under European Union Public Licence (EUPL) version 1.2", followed by the full EUPL v1.2 text. Confirmed. The GitHub API reports `NOASSERTION` because it does not auto-detect EUPL. Source: https://github.com/ConnectingEurope/eInvoicing-EN16931/blob/master/LICENSE.txt
  - Latest release: `validation-1.3.17` (2026-10-12). Source: https://github.com/ConnectingEurope/eInvoicing-EN16931/releases
- **OpenPEPPOL/peppol-bis-invoice-3**
  - The repo has no LICENSE/NOTICE/COPYING file, and the GitHub API returns no licence. The README only points to the service desk. Source: https://github.com/OpenPEPPOL/peppol-bis-invoice-3
  - The schematron header says the business terms are "reproduced with permission from CEN. CEN bears no liability…". Source: https://github.com/OpenPEPPOL/peppol-bis-invoice-3/blob/master/rules/sch/PEPPOL-EN16931-UBL.sch
  - The current BIS 3.0 HTML spec contains no licence or copyright statement (searched the full text). Source: https://docs.peppol.eu/poacc/billing/3.0/bis/
  - The only stated terms found are OpenPEPPOL's 2014 "BIS common text" v1.00, which releases BIS _specifications_ under Creative Commons BY-NC-ND ("not allowed … to change the work … or use them commercially" without permission). Source: https://openpeppol.github.io/documentation/PEPPOL%20BIS%20Common%20text%20and%20introduction%20-%20ver%201%202014-04-14.pdf
  - Whether that applies to the 2026 validation artefacts: UNCONFIRMED. Risk: redistributing modified Peppol .sch/.xslt files commercially. Safest course: bundle them unmodified, attribute OpenPeppol, and ask OpenPeppol if the project goes commercial.
- **itplr-kosit/validator**
  - Apache-2.0 per the GitHub API and the LICENSE file. Source: https://github.com/itplr-kosit/validator
- **itplr-kosit/validator-configuration-bis**
  - Apache-2.0 per the GitHub API and the LICENSE file.
  - Its NOTICE reads "KoSIT XML-Validator Configuration for XRechnung / Copyright 2020 Koordinierungsstelle für IT-Standards" (an XRechnung copy-paste).
  - The README says the configuration "uses validation artefacts published by OpenPeppol" and that KoSIT "excludes any liability".

  Source: https://github.com/itplr-kosit/validator-configuration-bis

- The bundled XSLTs `resources/peppol/billing-bis/3.0.21/CEN-EN16931-UBL.xslt` and `PEPPOL-EN16931-UBL.xslt` carry NO licence or copyright header; they begin directly with the stylesheet and schematron-skeleton comments. Source: https://github.com/itplr-kosit/validator-configuration-bis/tree/master/resources/peppol/billing-bis/3.0.21
- So the Apache-2.0 file at the repo root does not clearly relicense the OpenPeppol/CEN-derived content. The terms of the original artefacts still apply (EUPL-1.2 for CEN; unclear for Peppol).
- Version gap: the KoSIT configuration bundles Peppol 3.0.21, while OpenPEPPOL master is already at 3.0.22 (October 2026 hotfix). Release tag `3.0.22` has no downloadable assets, so there is no bundle with its own terms. Source: https://github.com/OpenPEPPOL/peppol-bis-invoice-3/releases
- Tension with the licences: SaxonJS runs Stylesheet Export Files (SEF), which are compiled by Saxon-EE or the XX compiler in the Node package. A saxon-js app would therefore ship the CEN and Peppol XSLTs as compiled SEF, a changed form. That conflicts with "bundle unmodified" if the BY-NC-ND reading applies to Peppol. Source: https://www.saxonica.com/html/download/javascript.html

---

## 4. KoSIT validator v1.6.3

- v1.6.3 was released on 2026-08-20. The fix it contains: "unrestricted URI resolution in STRICT_LOCAL mode allows remote stylesheet inclusion" (GHSA-hg2c-p2m3-q29m). Lombok was also removed. Assets: `validator-1.6.3-standalone.jar`, `validator-1.6.3.zip`. Source: https://github.com/itplr-kosit/validator/releases/tag/v1.6.3
- Upgrade from 1.6.2: yes, because of the security fix.
- CLI form: `java -jar validator-<version>-standalone.jar -s <scenario-config-file> [-r <repository-path>] [OPTIONS] [FILE]...` Source: https://github.com/itplr-kosit/validator/blob/main/README.md
- Flags (from the help text of 1.6.2, reproduced in the BIS config README; 1.6.3 changed nothing on the CLI per its changelog):

  | Flag                                   | Meaning                                               |
  | -------------------------------------- | ----------------------------------------------------- |
  | `-s, --scenarios`                      | Location of scenarios.xml (required, repeatable)      |
  | `-r, --repository`                     | Directory containing scenario content                 |
  | `-o, --output-directory`               | Output directory for results                          |
  | `-h, --html, --extract-html`           | Extract HTML content of the report as a separate file |
  | `-p, --print`                          | Print the result to stdout                            |
  | `-c`                                   | Check the result against an assertions file           |
  | `-D, --daemon`                         | Start the HTTP daemon                                 |
  | `-H`                                   | Daemon host (default localhost)                       |
  | `-P`                                   | Daemon port (default 8080)                            |
  | `-T`                                   | Daemon worker threads                                 |
  | `-G, --disable-gui`                    | Disable the daemon GUI                                |
  | `-?, --help`                           | Show help                                             |
  | `-d` / `-X` / `-l`                     | Debug and log level                                   |
  | `-m`                                   | Memory stats                                          |
  | `--report-prefix` / `--report-postfix` | Report name prefix and postfix                        |

  Source: https://github.com/itplr-kosit/validator-configuration-bis/blob/master/README.md

- Confirmed for v1.6.3 by `docs/cli.md` at tag v1.6.3: `-s` is repeatable; `-r` can be paired in order or named (`-s "NAME=file" -r "NAME=path"`); input can also come from stdin. Feature flags: `-D`, `-p`, `-h` (extract HTML), `-m`, `-c`. Return codes: `0` all acceptable; a positive N is the number of rejected files; `-1` bad arguments; `-2` configuration error. Source: https://github.com/itplr-kosit/validator/blob/v1.6.3/docs/cli.md
- Note: `-h` is NOT help; help is `-?`.
- BIS example: `java -jar bin/validator.jar -s scenarios.xml -r "" -h -o result-reports/ test-files/good/ubl/*.xml`. Source: same README
- Daemon mode:
  - Requests: `POST` with the raw XML as the HTTP body (multipart is not supported).
  - Status codes: 200 acceptable, 406 not acceptable, 400 bad request, 405 not POST, 422 scenario or processing error, 500 server error.
  - Health check: `GET /server/health`.
  - No authentication is built in; the docs recommend putting it behind a reverse proxy.

  Source: https://github.com/itplr-kosit/validator/blob/main/docs/daemon.md

- Java: the standalone uber-JAR "comes with JAXB embedded and can be used with Java >= 11". Sources: https://github.com/itplr-kosit/validator/blob/main/README.md; pom.xml has `<release>11</release>` (https://github.com/itplr-kosit/validator/blob/main/pom.xml)
- Docker:
  - The repo has no runtime Dockerfile or official image. The only Docker use is `.mvn/createBuildImages.sh`, which builds CI Maven images. Source: https://github.com/itplr-kosit/validator/blob/main/.mvn/createBuildImages.sh
  - Docker Hub has community images (not official, not from KoSIT), for example `apps4everything/kosit-validator-peppol` ("KoSIT Validator 1.6.3 configured for Peppol Billing BIS 3.0.21"). Source: https://hub.docker.com/v2/search/repositories/?query=kosit
  - So there is no official Docker image (confirmed for the GitHub repo; KoSIT's GitLab registry was not checked).

---

## 5. EN 16931 rule IDs (UBL)

- File: `ubl/schematron/abstract/EN16931-model.sch`. It holds the abstract rules; the concrete XPath tests live in `ubl/schematron/UBL/`. All 12 rules exist, and every one has `flag="fatal"`. Source: https://github.com/ConnectingEurope/eInvoicing-EN16931/blob/master/ubl/schematron/abstract/EN16931-model.sch
- Exact rule texts:

| ID       | Exact rule text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BR-CO-10 | Sum of Invoice line net amount (BT-106) = Σ Invoice line net amount (BT-131).                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| BR-CO-13 | Invoice total amount without VAT (BT-109) = Σ Invoice line net amount (BT-131) - Sum of allowances on document level (BT-107) + Sum of charges on document level (BT-108).                                                                                                                                                                                                                                                                                                                                            |
| BR-CO-14 | Invoice total VAT amount (BT-110) = Σ VAT category tax amount (BT-117).                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| BR-CO-15 | Invoice total amount with VAT (BT-112) = Invoice total amount without VAT (BT-109) + Invoice total VAT amount (BT-110).                                                                                                                                                                                                                                                                                                                                                                                               |
| BR-CO-16 | Amount due for payment (BT-115) = Invoice total amount with VAT (BT-112) -Paid amount (BT-113) +Rounding amount (BT-114).                                                                                                                                                                                                                                                                                                                                                                                             |
| BR-CO-17 | VAT category tax amount (BT-117) = VAT category taxable amount (BT-116) x (VAT category rate (BT-119) / 100), rounded to two decimals.                                                                                                                                                                                                                                                                                                                                                                                |
| BR-S-08  | For each different value of VAT category rate (BT-119) where the VAT category code (BT-118) is "Standard rated", the VAT category taxable amount (BT-116) in a VAT breakdown (BG-23) shall equal the sum of Invoice line net amounts (BT-131) plus the sum of document level charge amounts (BT-99) minus the sum of document level allowance amounts (BT-92) where the VAT category code (BT-151, BT-102, BT-95) is "Standard rated" and the VAT rate (BT-152, BT-103, BT-96) equals the VAT category rate (BT-119). |
| BR-S-09  | The VAT category tax amount (BT-117) in a VAT breakdown (BG-23) where VAT category code (BT-118) is "Standard rated" shall equal the VAT category taxable amount (BT-116) multiplied by the VAT category rate (BT-119).                                                                                                                                                                                                                                                                                               |
| BR-Z-08  | In a VAT breakdown (BG-23) where VAT category code (BT-118) is "Zero rated" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amount (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Zero rated".                                                                                                                                                   |
| BR-E-08  | In a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Exempt from VAT" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amounts (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Exempt from VAT".                                                                                                                                    |
| BR-AE-08 | In a VAT breakdown (BG-23) where the VAT category code (BT-118) is "Reverse charge" the VAT category taxable amount (BT-116) shall equal the sum of Invoice line net amounts (BT-131) minus the sum of Document level allowance amounts (BT-92) plus the sum of Document level charge amounts (BT-99) where the VAT category codes (BT-151, BT-95, BT-102) are "Reverse charge".                                                                                                                                      |
| BR-AE-10 | A VAT breakdown (BG-23) with VAT Category code (BT-118) "Reverse charge" shall have a VAT exemption reason code (BT-121), meaning "Reverse charge" or the VAT exemption reason text (BT-120) "Reverse charge" (or the equivalent standard text in another language).                                                                                                                                                                                                                                                  |

- In the schematron, each message is prefixed `[ID]-`, for example `[BR-CO-15]-Invoice total amount with VAT …`.
- The rule IDs are not version-pinned here. This is master as of 2026-12-02; the latest tag is validation-1.3.17.

---

## Unconfirmed

1. Belgium: the Royal Decree of July 2025 itself was not fetched; Peppol BIS UBL as the default format is sourced from PwC (with the einvoice.belgium.be FAQ saying "should in theory be exchanged via Peppol").
2. Germany: the content of the third BMF letter of 15 Oct 2026; only its existence is confirmed by the BMF FAQ.
3. France: the specific base syntaxes (UBL / UN/CEFACT CII / Factur-X) of XP Z12-012; whether Peppol is a required or permitted channel; the history of the original 2024 dates and the postponement.
4. Poland: that the pre-postponement start date was 1 July 2024.
5. OpenPeppol: licence terms for the current (2026) BIS 3.0 validation artefacts; only the 2014 CC BY-NC-ND specification statement was found.
6. SaxonJS 3 (`saxonjs-he` / `xslt3-he`) licence text; the Saxonica online "conditions" page for SaxonJS 2 (the npm LICENSE.txt was used instead).
7. KoSIT: whether KoSIT publishes an image in its own GitLab registry (projekte.kosit.org). The long-form `--help` text for 1.6.3 was not run; the main flags are confirmed by `docs/cli.md` at v1.6.3.
