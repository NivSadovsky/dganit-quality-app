# Product

<!-- impeccable:product-schema 1 -->
<!-- Draft written 2026-12-21 from the codebase and the project history, without a user interview. Every fact below was observed in code or confirmed by the user earlier; items marked (to confirm) are inferences. -->

## Platform

web (installable PWA, used mostly on phones and tablets)

## Users
Sadovsky Ltd (סדובסקי בע״מ) quality staff. Primary: Dganit, quality manager (role INSPECTOR), who inspects goods on the factory floor and at the warehouse, usually standing, on a phone or tablet. Secondary: administrators (ADMIN) who review results, export reports and follow up with suppliers. Login is a personal numeric code, no username.

## Product Purpose
Replace paper and Excel quality checks with one place that records, scores and reports them:
- **Order inspections** (הזמנות): per purchase-order item, product-type checklists, photos, findings, a verdict, and a Hebrew or English PDF report.
- **Production-floor checks** (בדיקות ייצור): a day, with rounds; per machine, the worker (defaults to the previous day's worker), active or inactive, OK/not-OK checks, dimensions; a per-day PDF.
- **Subcontractor inspections** (קבלני משנה): per delivery, general details, up to 20 products with mm dimensions and a visual check, remarks, up to 10 photos, a signature, and a PDF.
- **Supplier follow-up** (פניות לספקים): orders with a finding that needs contact, tracked as needed / contacted / resolved.
- Excel export of all inspections.
Success: Dganit finishes a check with a thumb, without typing more than she must, and the report that goes to a supplier or customer is ready to send without editing.

## Operating Context
- Hebrew, right to left. English exists only for on-demand PDF reports.
- Hosted on Railway (Postgres, local file storage for photos). Photos are downscaled on upload (max 1600px, JPEG q80).
- The server runs in UTC; all dates shown use Asia/Jerusalem.
- Source data from the business: purchase orders imported from PDFs, Dganit's production Excel ("דוח איכות ייצור.xlsx", git-ignored because it is real business data).

## Capabilities and Constraints
- Reports must be correct in right-to-left layout; react-pdf does not mirror flex rows, so Hebrew PDFs lay rows out explicitly right to left.
- Mixed Hebrew and Latin text (sizes like 40X60, codes like SDV-7788) must keep its reading order in PDFs; free text is laid out word by word.
- Errors thrown by server actions are hidden in production; user-visible errors are fixed Hebrew messages.
- No production data is created or changed during testing.

## Brand Commitments
Sadovsky logo (`public/logo.png`, blue and white block lettering "SADOVSKY Household Products"). Deep navy brand blue. App title "סדובסקי · איכות ובקלות". Part of a family of Sadovsky internal tools that share one look (see the order-intake and container-planner tools).

## Evidence on Hand
Real purchase orders and Dganit's production Excel are in `reference/` (git-ignored). No customer testimonials or metrics exist; none should be invented.

## Product Principles
- Tap targets and contrast first: it is used standing up, one-handed, in a factory (44px minimum).
- Colour is never the only signal: status also has an icon and a word.
- What was entered is never lost: autosave on every change.
- A report leaves the building only when a person has reviewed it.
- Hebrew first; copy changes only on request. (to confirm)
