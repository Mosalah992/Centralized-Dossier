# Open the Cabinet and Solar to public reading

## Scope

Retire the Reports and Solar passphrase gates. Make `/reports`, its filing routes and read APIs (including `/api/filings/:id`) public, and make `/solar` and its read APIs available without a writ. Keep the Cabinet and Solar read-only: public clients cannot add, move or remove war-table pins or stamp Clerk filings. Remove the password prompts and redirects from both page flows.

This changes the Reports and Solar gate boundary and exposes existing member-authored report and filing text publicly, including author names already selected for display, application/request text, and Solar Clerk records. It does not change Google Sheets scope, the Chronicle gate, KV/D1 schema, or the public asset set. D1 remains read-only from public routes; the scheduled reporter and Scribe filing routes retain their current ownership of writes. Clerk stamp writes are disabled.

## Invariants and design

- Keep public API responses `Cache-Control: no-store`; with no user-specific authorization, they no longer need `Vary: Cookie`.
- Preserve same-origin JSON checks for any route that still accepts writes. Public routes introduced here expose only GET data; public writes are refused.
- Do not return Discord handles or user IDs. Existing report attribution remains the in-world `author_name`; Clerk output retains only its existing filing fields.
- The spreadsheet remains authoritative and read-only. No Sheets scope or member roster field changes.

## Live verification

After deployment, request `/reports`, `/reports/<id>`, `/api/reports`, `/api/reports/summary`, `/api/filings/<id>`, `/solar`, `/api/solar/pins`, and `/api/solar/clerk` without cookies on the deployment hostname. Confirm the pages open directly, data routes return public read-only data with `Cache-Control: no-store`, and POST/PATCH/DELETE pin or stamp attempts are refused. Verify the same on the canonical host after the deployment URL.
