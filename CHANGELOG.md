# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.4.5] - 2026-12-26

### Fixed
- Payroll now applies the right employee or technician filter, follows pagination and distinguishes unavailable totals from zero.
- Revenue reports verify Report 175 and pace requests for additional pages.
- Mutation previews show the exact request target without mixing status messages into JSON or CSV output.

### Security
- Updated Axios, redirect handling, semver, and development dependencies to patched releases.
- Pinned minimatch 11 for dependencies requesting 10 to retain Oclif 4 and Node 20 support. Installs that ignore the published shrinkwrap may still resolve minimatch 10.

## [0.4.4] - 2026-10-25

### Fixed
- Updated runtime and test dependencies to include the security fixes merged since 0.4.3, with matching package-lock and shrinkwrap files.
- Moved configuration validation to Zod 4.6.6 while preserving the existing accepted configuration shapes and user-facing errors.

### Changed
- Pinned maintainer packaging to npm 11.19.1 for reproducible shrinkwrap handling.

## [0.4.3] - 2026-08-17

### Fixed
- Upgraded Oclif and its help plugin, and pinned Oclif's EJS renderer to the compatible patched EJS 6 release, removing the vulnerable Jake/filelist dependency chain from published installs.
- Upgraded minimatch and brace-expansion to patched releases.
- Migrated the development toolchain to ESLint 10 and refreshed Vitest/Vite/PostCSS so repository and production audits both report zero vulnerabilities.
- Preserved caught authentication and configuration errors as `cause` values while keeping the CLI's existing user-facing messages.

## [0.4.2] - 2026-07-22

### Fixed
- Raised the Axios dependency floor to `1.18.1` to close the current proxy, authentication, form serialization, `NO_PROXY`, and HTTP/2 upload advisories.
- Published the CLI's tested dependency tree through `npm-shrinkwrap.json` so installs receive patched brace-expansion versions instead of relying on a repository-only lockfile.
- Added an npm audit gate to pull request, `main`, and release workflows so moderate-or-higher dependency regressions block shipping.

## [0.4.1] - 2026-06-27

### Fixed
- Published the dependency audit cleanup from `main`, including patched transitive `form-data` resolution and the upgraded `@oclif/core` / `js-yaml` path for new npm installs.

## [0.4.0] - 2026-06-10

### Added
- `st jobs equipment get|attach|detach|detach-bulk` for ServiceTitan ST-77 job equipment links, with write/delete operations protected by confirmation and `--dry-run`.
- `st appointments set-summary` for the ST-77 private-preview appointment summary endpoint.
- `st estimate-templates list|get`, `st proposal-templates list|get`, and `st proposal-types list` for ST-77.2 Sales template discovery.
- `st jobs list --equipment-ids` and `st jobs update --summary-of-work`.
- `st api delete --body` for DELETE endpoints that require a JSON request body.

### Changed
- Job, appointment, and job type output now exposes new ST-77 fields such as equipment IDs, appointment summaries, job type custom field IDs, and default estimate-sold action.

## [0.3.8] - 2026-06-07

### Fixed
- Updated the CLI dependency set to clear Dependabot audit findings, including the patched Axios and Vitest stacks.
- Tightened Vitest 4 mock typing in tests so lint, typecheck, and CI stay clean on Node 20 and 22.

## [0.3.7] - 2026-06-02

### Added
- `appointments list --starts-from` and `--starts-to` filters for scheduled appointment start dates.
- Regression coverage for appointment start-date filter API params.

### Changed
- Homebrew formula and package metadata aligned to the published npm release.

## [0.3.4] - 2026-03-27

### Fixed
- `memberships list --active` — flag now correctly sends `status='Active'` (lifecycle filter) instead of `active: true` (billing flag that includes Expired memberships)
- `memberships list` — removed implicit `default: true` on `--active` flag; command now returns all memberships by default, `--active` explicitly filters to Active only
- `reporting run` — rewrote to use POST to correct ST Reporting API path: `/report-category/{category}/reports/{id}/data` with `parameters` body array. Previous GET implementation always returned 404
- `reporting run` — output now correctly extracts `.data` rows from the paginated response envelope instead of dumping the raw `{fields, data, page, ...}` object
- `dist/` rebuilt — several prior source fixes (memberships, reporting) were not reflected in compiled output


## [0.3.3] - 2026-03-27

### Fixed
- `jobs list` — switched API parameter from `status` to `jobStatus` (ST API silently ignored `status`, returning all statuses including Canceled)
- `jobs list --completed-from/to` — now defaults to `jobStatus=Completed` filter; Canceled jobs with a `completedOn` date no longer inflate counts
- Snapshot intelligence — `jobs_today` and `jobs_this_week` now explicitly filter `jobStatus=Completed`; previous counts included Canceled jobs (e.g. 9 → 5 jobs today)
- Test assertion in `jobs.test.ts` updated to expect `jobStatus` param
- Stress-tested against BigQuery ground truth: jobs today 5/5 ✅, jobs this week 85/85 ✅, revenue MTD $319,139.11 ✅

## [0.3.2] - 2026-03-27

### Fixed
- Active memberships count — changed filter from `active: true` (billing flag, includes Expired memberships) to `status: 'Active'` (correct lifecycle status filter); count corrected from 9,108 → 1,572
- Open estimates count — removed `MAX_COUNT_RECORDS = 10,000` hard cap in `countResults()`; full pagination now returns accurate count (34,385 vs previous capped 10,000)
- Homebrew formula updated from v0.1.0 → v0.3.1 with correct SHA256 (`99cb9b78ce67a39f0f06cd3c64f154dc78dfad5bbcc432ed0ee091eea6389344`)
- `bin` entry in `package.json` — removed leading `./` from `./bin/run.js` to resolve npm publish validation warning

## [0.2.3] - 2026-03-26

### Added
- MIT `LICENSE` file (also added to `package.json` `files` array)
- CI, npm version, and MIT license badges to README
- Requirements section to README (Node >=20, `libsecret` on Linux)
- Environment Variables reference section to README
- `.editorconfig`

### Changed
- Auth login error messages improved — specific guidance for 401 and 403 responses

### Fixed
- `promptSecret` now throws a clear error on non-interactive stdin (TTY guard)

## [0.2.2] - 2026-03-26

### Fixed
- Revenue command (`st revenue`) rewritten to use **Report 175** (Business Unit Dashboard via the Reporting API) instead of invoice aggregation. Revenue now matches the ServiceTitan dashboard within 0.24% — the old approach was off by up to 7× due to missing server-side date filtering on the invoices endpoint.
- Falls back to invoice aggregation only in test contexts where `post()` is unavailable
- Updated `revenue.test.ts` and `snapshot.test.ts` to mock Report 175 responses
- 150/150 tests passing

## [0.2.1] - 2026-03-26

### Fixed
- Customer list `phone`/`email` extraction — correctly reads from `contacts[]` array with fallback chain; empty values on list responses are now expected and documented
- Entity mapper cleanup for remaining fields across all domains
- Entity mapper field corrections for invoices, estimates, dispatch, and jobs:
  - Invoices: handle nested `status` object `{value: '...'}`
  - Jobs: read `jobStatus` (not `status`); fall back ID→name for `customer`/`type`/`businessUnit`
  - Estimates: handle nested `status`, resolve customer from ID or nested object
  - Dispatch: add `arrivalWindowStart`/`arrivalWindowEnd` for appointment times
- Revenue/snapshot date filter params corrected; total string parsing fixed
- Added entity unit tests (`test/lib/entities.test.ts`)

## [0.2.0] - 2026-03-26

### Added
- **Telecom/Calls commands** — `st calls list`
- **Payroll commands** — `st payroll list`
- **Inventory commands** — `st inventory list`, purchase orders, vendors, warehouses
- **Timesheets/Activities commands** — `st timesheets list`, `st activities list`
- Coverage gap fill for existing domains:
  - `st locations list/get`
  - `st business-units list`
  - `st employees list`
  - `st job-types list`
  - `st appointments list`

## [0.1.6] - 2026-03-26

### Fixed
- Entity mapper field paths corrected for jobs, invoices, memberships, estimates, dispatch, and customers (P0 + P1 issues):
  - Jobs: `jobStatus` (not `status`), ID→name fallback for customer/type/businessUnit
  - Invoices: nested `status` object handling
  - Memberships: `from`/`to` date fields (not `start`/`end`), type/customer resolution from IDs or nested objects
  - Estimates: nested `status`, customer from ID or nested object
  - Dispatch: `arrivalWindowStart`/`arrivalWindowEnd` for appointment times
  - Customers: phone/email extracted from `contacts[]` array
- Revenue: filter out void/cancelled AND zero-value invoices
- Snapshot: use `jobStatus` param (not `status`), fix `jobs_this_week` date range

## [0.1.5] - 2026-03-26

### Added
- Comprehensive audit of CLI behavior; hardened edge cases across commands
- Expanded test suite: `test/commands/auth.test.ts`, `test/commands/get-commands.test.ts`, `test/commands/pagination-flags.test.ts`, `test/commands/write-ops.test.ts`, `test/lib/auth.test.ts`, `test/lib/entities.test.ts` (total 75 tests → 100+)
- `--active` / `--inactive` filter flags on list commands that support them (customers, jobs, invoices, estimates, bookings, leads, memberships, pricebook)
- `st jobs book` — `priority` flag added
- Auth: detect and report stale or revoked tokens

### Changed
- README expanded with full command reference, flags documentation, output format examples, and troubleshooting section

### Fixed
- Dispatch capacity: correct field mapping for available/scheduled counts
- CI workflow: add Node matrix, run typecheck before tests

## [0.1.4] - 2026-03-26

### Added
- **Full Phase 1 → Phase 3 feature set in a single release:**
  - Phase 1: Authentication (OAuth 2.0 client credentials), `st customers`, `st jobs`, `st invoices`, `st techs`
  - Phase 2: `st memberships`, `st estimates`, `st leads`, `st pricebook`, `st dispatch`, `st reporting`, `st revenue`, `st snapshot`, `st api` (escape hatch)
  - Phase 3 (write operations): `st customers create/update`, `st jobs book/update/cancel/complete`, `st dispatch assign`, `st leads convert/dismiss`, `st bookings accept/dismiss`
  - Shell completion installer (`st completion install`)
- GitHub Actions CI workflow (`.github/workflows/ci.yml`)
- GitHub Actions release workflow (`.github/workflows/release.yml`)
- Homebrew formula (`Formula/servicetitan-cli.rb`)
- `.npmignore` — excludes `__mocks__`, test files, and dev config from published package
- `test/helpers.ts` — `createTestContext()` and mock factories for Vitest
- `src/lib/intelligence.ts` — `getRevenueSummary()` and `getSnapshotSummary()` (intelligence layer)
- `src/lib/date-ranges.ts` — date range resolution for revenue/snapshot periods
- `src/lib/write-ops.ts` — shared helpers for write operation body building and confirmation
- `src/lib/prompts.ts` — `promptText()`, `promptSecret()`, `confirmAction()`
- `ST_AGENT_MODE=1` environment variable for compact JSON output in AI/automation contexts
- `--dry-run` mode for all mutating commands — prints the request body without executing
- `--yes` flag for all mutating commands — skips confirmation prompts
- `--fields` flag on all list/get commands for selective field output
- `--compact` flag and `compact` config option for trimmed output
- `--output table|json|csv` flag (and `ST_OUTPUT` env var) on all commands
- `--profile` flag and `ST_PROFILE` env var for multi-tenant support
- Agent mode output (`ST_AGENT_MODE=1`) strips null/empty fields from JSON
- 75 tests across all command groups and lib modules

### Changed
- `BaseCommand` significantly expanded: `initializeRuntime()`, `renderRecords()`, `renderRecord()`, `renderPayload()`, `parseFields()`, formatting helpers
- `ServiceTitanClient` expanded: full ROUTE_TABLE (80+ paths), retry logic for 401/429, per-report throttling for Reporting API, `get/post/put/patch/delete` + Raw variants
- Config schema validated with Zod; config files created with `0o600` permissions

## [0.1.0] - 2026-03-26

### Added
- Initial release — 46 commands, 14 command groups, OAuth2, full ServiceTitan API coverage
- Core library (`src/lib/client.ts`, `src/lib/auth.ts`, `src/lib/config.ts`, `src/lib/entities.ts`, `src/lib/output.ts`, `src/lib/pagination.ts`, `src/lib/prompts.ts`)
- Commands: `st auth login/logout/status/token`, `st customers list/get`, `st invoices list/get`, `st jobs list/get`, `st techs list/get`
- Pagination (`hasMore`-based, `--all` flag, `--page-size` flag)
- Table, JSON, and CSV output formats
- Profile-based multi-tenant configuration (`~/.config/st/config.json`)
- Keytar-based credential storage in OS keychain
- Integration and production environment support

[Unreleased]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.4.3...HEAD
[0.4.3]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.4.2...v0.4.3
[0.4.2]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.3.8...v0.4.0
[0.3.8]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.3.7...v0.3.8
[0.3.7]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.3.4...v0.3.7
[0.2.3]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.1.6...v0.2.0
[0.1.6]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/montrellcruse/servicetitan-cli/compare/v0.1.0...v0.1.4
[0.1.0]: https://github.com/montrellcruse/servicetitan-cli/releases/tag/v0.1.0
