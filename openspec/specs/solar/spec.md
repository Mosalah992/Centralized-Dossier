# Solar Specification

## Purpose

The public, read-only view of High Command's room: the realm map and pins, notes, and Clerk filings.

## Requirements

### Requirement: Public Solar reading

`/solar`, `GET /api/solar/pins` and `GET /api/solar/clerk` SHALL be available without a password, cookie or writ. Every Solar API response SHALL carry `Cache-Control: no-store` and SHALL NOT vary by cookie.

#### Scenario: Reader enters the Solar
- **WHEN** a reader opens `/solar` directly
- **THEN** the room opens without redirecting to Ancarion's plate for a password

### Requirement: Read-only public Solar

Public readers SHALL be able to inspect pins, map notes and Clerk filing details. Pin creation, movement and removal SHALL return 403. Clerk stamp requests SHALL return 403. The public interface SHALL hide pin editing and stamping controls.

#### Scenario: Public pin mutation
- **WHEN** an unauthenticated request attempts to create, edit or remove a pin
- **THEN** it receives 403 and the stored pins do not change

#### Scenario: Public Clerk stamp
- **WHEN** an unauthenticated request attempts to approve or deny a Clerk filing
- **THEN** it receives 403 and the filing's stamp does not change

### Requirement: Retired password endpoint

`POST /api/solar/gate` SHALL return 410 and SHALL NOT issue a writ. The compatibility `GET` response SHALL report the Solar as open.
