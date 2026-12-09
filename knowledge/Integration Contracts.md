# Integration Contracts

## Google Sheets

The spreadsheet is authoritative and is queried read-only. Use title-based tab resolution because gids and the year-bearing Calendar tab title change. `docs/sheet-schema.md` is the detailed parser contract; update it after a verified source-sheet restructure.

## Chronicle and filings

`POST /api/chronicle/gate` verifies the volume word and issues a scoped writ. `GET /api/chronicle` validates it, serves authored months, and may append redacted filings from `CHRONICLE_FILINGS`.

The `chronicler` Worker runs nightly at 04:00 UTC. It reads Discord Informants channels, redacts identifiers using `shared/filings.ts`, stores at most 60 filings, and protects itself from Worker subrequest limits with a 40-channel fetch budget.

## Public Reports reader routes

`GET /api/reports`, `GET /api/reports/:id` and `GET /api/reports/summary` are public. Every response is sent through `reportsJson` with `Cache-Control: no-store`; no response varies by cookie. The old `POST /api/reports/gate` endpoint returns 410 and never issues a writ. Reports are read from D1 only; the reporter remains the collector and writer.

The public reader exposes report text and the in-world author attribution already stored in D1. It does not expose Discord handles or IDs.

## Public Solar and read-only war table

`/solar` is public. `GET /api/solar/pins` and `GET /api/solar/clerk` return the war table pins and pending/recently stamped filings without a writ. Solar responses use `Cache-Control: no-store` and do not vary by cookie. The old `POST /api/solar/gate` endpoint returns 410 and never issues a writ.

Public Solar clients cannot write: pin `POST`, `PATCH` and `DELETE` routes and Clerk stamp `POST` return 403. The interface hides those controls and displays the map and Clerk as read-only. Existing pins remain in `solar_pins` (`migrations/0005_solar_pins.sql`) in the `thalmor-reports` D1 database; this change does not alter that data or schema.
## Reports ingestion and storage

`reporter/` is the dedicated scheduled Worker. Its category IDs live in `reporter/src/config.ts`; the collector resolves each one as a category, text channel, or forum rather than assuming its Discord type. `shared/reports.ts` drops bots, system messages, embeds, attachment-only content, URLs (including bare domains), and reports shorter than 300 characters before any D1 write.

`REPORTS` binds the dedicated `thalmor-reports` D1 database in both Pages and the collector. `migrations/0002_reports.sql` is applied locally and remotely. The `reports` table uses the Discord message id for idempotent upserts (the Scribe's filings are stored as `scribe-<n>`) and contains no Discord handle. `author_name` holds the filer's in-world roster name or NULL; see "Reports attribution" below.

Category collection policy remains explicit in `reporter/src/config.ts`. Military and Informants treat every readable text or forum child as a report source because their child channels use in-world names; the channel name becomes the report subcategory. Other category roots retain the narrower `*-report` / `*-reports` child-name rule. Category IDs are therefore sufficient configuration, provided the bot has View Channel and Read Message History on each inherited or explicitly permitted child.

`migrations/0003_reports_severity.sql` adds the constrained `severity` field and its timestamp index. The collector accepts a standalone `Severity: <level>` field anywhere in the official Military or Informants template, including Discord-bold labels and a valid value on the following line. It removes the field before storage and uses `unassessed` for a blank, missing, or invalid value; it never infers severity from narrative prose. `/api/reports` may filter by a valid severity alongside category before its cursor pagination; public responses use `Cache-Control: no-store` and do not vary by cookie.

## Embassy room

The room uses the existing public Reports routes for its Cabinet. It reads `GET /api/reports` with `from`/`to` and `cursor`, thirty at a time, and `GET /api/reports/:id` for a letter opened by address. The summary, search and filters are part of the public API contract. A report's wing (`shared/wings.ts`) is read from its category on the client; nothing about it is stored. The board's sections are `propaganda`, `recruitment`, `festivities`, `standing-orders`, `spiritual-guidance` and `bounties` (`shared/room.ts`); the Librarian backend must post to these slugs. The board, the Scribe Table (`/scribe-table`, formerly the Lectern at `/lectern`, which still opens it; `RoomStatus.scribeTable`) and the shelf ask `/api/room/board`, `/api/room/board/:section`, `/api/room/status` and `/api/room/books/:slug` (contract: `shared/room.ts`, `shared/books.ts`); `/api/room/status` and the board are served since the Scribe (2026-11-02, below); `/api/room/books/:slug` is not, and every unknown `/api/*` path answers `404 {"error":"not-found"}` with `Cache-Control: no-store` from the root middleware (`guardApiFallback` in `functions/lib/assets.ts`), which the room reads as "not yet consecrated".

## Consultation register (retired)

Retired 2026-10-20: `/api/register` and `/api/register/entry` no longer exist and the `REGISTER` D1 binding is gone from `wrangler.toml`. The `thalmor-register` database and `migrations/0001_register.sql` were left in place, untouched; the code is in git history.

## Secrets

Secrets are Cloudflare secrets or gitignored local environment files. They are never documentation examples, fixtures, issue text, or agent memory. Required values include the Sheets service-account JSON, Chronicle gate secret, and Discord bot token for the Chronicler.

## Public host

`https://thalmor-archives.com` is canonical. `functions/_middleware.ts` redirects the production Pages hostname with a 308 response, including its path and query. Keep the redirect narrow: Pages preview hostnames are the release gate for feature branches.

## Reports search, summary and deep links

`/api/reports` also accepts `q` (1–80 characters, case-insensitive `LIKE` over title and body with `%`, `_` and `\` escaped), `subcategory`, and inclusive `from`/`to` dates; malformed values are ignored, never widened. `/api/reports/:id` returns one filing (an id is a numeric Discord message id or the Scribe's `scribe-<n>`, one definition in `shared/reports.ts` `isReportId` shared with the `/reports/:id` browser route; anything else is a 404 before reaching D1, and the id is checked before reaching D1). `/api/reports/summary` returns counts only — by category × severity for all time and the last 7 days, and per desk (category, subcategory) for the last 30 days with how many were unassessed. It is computed per request with no shared cache. `migrations/0004_reports_lookup.sql` adds the `(subcategory, timestamp)` index. The public reader holds its filters in the page URL and opens `/reports/:id` directly.

## Reports attribution

The collector reads the archive's public `/api/volumes/roster` once per run (overridable with `ROSTER_URL`), maps each member's column E handles to their column C name in memory, and stores only the resolved name in `author_name`. A handle claimed by two members resolves to NULL; unmatched filers are NULL. If the roster cannot be read, the upsert keeps existing names (`COALESCE`); when it is read, the roster's answer replaces them, so a removed member stops signing filings. No handle, username, display name or Discord user id is written to D1 or logged — the run log carries counts only. Attribution reaches only filings still inside the collector's per-channel read window (the last 100 messages).

## The Scribe

The report writer, from two doors with one drawing (`openspec/changes/add-scribe`). `shared/filing.ts` is the model both doors check with: four kinds of filing and where each files (a report to its wing of the Cabinet, a Bulletin Post to the board, an Application or a Public Request to the Clerk Table), the reporting structure (a report names one of five wings, `REPORT_WINGS`: Embassy, Intelligence, Military, Logistics, Auxiliary, and one of eight kinds, `REPORT_KINDS`: Activity, Incident, Investigation, Operation, Intelligence, Inspection, Personnel, Administrative), five levels mapped onto the Cabinet's severities, the fields in order, `checkFiling` and `checkFilingSoFar`.

- **Drawing:** the reader's browser draws a `ParchmentRequest` (filing, entry number, stamp) with `web/src/scribe/Parchment.tsx`, as HTML over the paper in `web/src/assets/scribe/`. No route draws, and nothing on Discord is an image.
- **Discord:** `POST /api/discord/interactions` checks the Ed25519 signature (`DISCORD_PUBLIC_KEY`) before reading. `/archives code` issues `THM-XXXX-XXXX`, stored as HMAC(`CODE_PEPPER`); `/report` is a five-step ephemeral wizard whose drafts live an hour in `filing_drafts`. The Scribe runs on Archivist Ancarion (application `1524083694598623553`), whose single interactions endpoint becomes this route: it keeps `/archives`, `/report` and `scribe:` components and modals, and hands every other interaction to `QUARTERMASTER_INTERACTIONS_URL` (the quartermaster Worker) byte for byte with `X-Signature-Ed25519` and `X-Signature-Timestamp`, relaying its status, content type and body; a 5xx, an error or no answer within 2.5 s is answered with a plain ephemeral message (`functions/lib/interactions-relay.ts`). `node scripts/discord-setup.mjs` reads the token from `.env` under `DISCORD_BOT_TOKEN` or `DISCORD_TOKEN`, whichever Discord accepts: `app` and `permissions` read; `register` adds the two commands one at a time, never replacing the quartermaster's; `endpoint` moves Ancarion's endpoint off the quartermaster onto the archive.
- **Website:** `GET/POST/DELETE /api/scribe/seal` (a code becomes a 2-hour `thalmor_scribe_seal` cookie, Path=/api/scribe, SameSite=Strict, signed under a key derived from `CODE_PEPPER`; wrong codes 8 per 10 minutes per address in `GATE_ATTEMPTS`), `POST /api/scribe/file` (open filings 3 an hour per address). All private, no-store; writes are same-site JSON.
- **Filing:** the row (`filings`, migrations/0006) and, for a report, a `reports` row `scribe-<n>` under its wing's name (`Military`, `Intelligence`...) with the Scribe category as subcategory and the mapped severity are written first; then the bot posts it to its channel (`channelFor`: `config/scribe.json` `channels[wing]` for a report, one per wing in the Archive category, else `channels[category]`) as an embed of the parchment's parts (edged in the level's `IMPORTANCE_INFO` ink) with a link button to `/filings/:id` on the origin the request reached, pinging `summons.command` (Strategic) or `summons.all` (Cataclysm). The `/report` wizard's last step previews the same embed. The collector skips bot messages, so nothing is filed twice.
- **Reading:** `GET /api/filings/:id` publicly answers a `FilingView` for Cabinet and Solar filings, without returning Discord handles or user IDs. Every response is `no-store`. A denied Bulletin Post remains undiscoverable; non-denied board posts are public. `GET /api/solar/clerk` publicly carries pending and recently stamped filing text. `/api/room/board` and `/api/room/board/:section` list Bulletin Posts not Denied.
- **Clerk Table:** `GET /api/solar/clerk` publicly lists waiting and recently stamped filing text. `POST /api/solar/clerk/:id {mark}` returns 403; stamping is disabled in the public interface.
- **Configuration:** `DISCORD_APP_ID`, `DISCORD_PUBLIC_KEY`, `DISCORD_GUILD_ID` and `QUARTERMASTER_INTERACTIONS_URL` are `[vars]`; `DISCORD_BOT_TOKEN` (Ancarion's) and `CODE_PEPPER` are secrets. Placeholders (`REPLACE_WITH_...`) are read as unset.
