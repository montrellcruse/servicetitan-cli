# ServiceTitan CLI

[![CI](https://github.com/montrellcruse/servicetitan-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/montrellcruse/servicetitan-cli/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@rowvyn/servicetitan-cli.svg)](https://www.npmjs.com/package/@rowvyn/servicetitan-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> A first-party quality CLI for the ServiceTitan API.
>
> Built by [**Rowvyn**](https://rowvyn.com) — [See the case study →](https://rowvyn.com/case-studies/servicetitan-cli)

ServiceTitan CLI brings customer, job, invoice, dispatch, Sales template, reporting, and operational intelligence workflows into a single `st` binary. It is built for developers, operators, and AI agents that need clean output, secure auth, fast scripting, and a reliable escape hatch when the named commands do not cover a niche endpoint yet.

<p align="center">
  <img src="demo.gif" alt="ServiceTitan CLI Demo" width="800">
</p>

## Why

ServiceTitan has no official CLI. The REST API is powerful but requires manual token management, pagination handling, and response parsing. This CLI:

- Handles OAuth 2.0 authentication with secure OS keychain storage
- Paginates automatically with `--all`
- Formats output as tables, JSON, or CSV
- Provides intelligence commands that combine multiple API calls into operational insights
- Supports AI agent workflows with compact structured output

## Requirements

- **Node.js** >= 20
- **macOS, Linux, or Windows**
- **Linux only:** `libsecret-1-dev` is required for secure credential storage
  ```bash
  # Debian/Ubuntu
  sudo apt-get install -y libsecret-1-dev
  # Fedora
  sudo dnf install -y libsecret-devel
  ```

## Installation

The package installs a single binary: `st`.

### npm

Linux note: `keytar` depends on `libsecret`. Install `libsecret-1-dev` before the npm global install on Ubuntu/Debian runners and workstations.

```bash
npm install -g @rowvyn/servicetitan-cli
st --version
```

### Homebrew

```bash
brew tap montrellcruse/servicetitan-cli
brew install servicetitan-cli
st --version
```

### Direct download

Standalone binaries are not currently published. Use the npm package or Homebrew formula instead.

## Quick Start

### Authentication

The first run is usually under a minute: authenticate once, then use named profiles for production and integration tenants.

```bash
$ st auth login
Profile name: acme
Environment: production
Client ID: cid_live_01JQ7Q2W9GQK1Q8D
Client Secret: ********************************
App Key: ak_live_01JQ7Q8X74A8K4X1
Tenant ID: 985798691
✓ Authenticated profile "acme" and set it as the default profile.
```

```bash
$ st auth status
Name        Environment  TenantId   Credentials  Default
acme      production   985798691  yes          true
acme-int  integration  985798691  yes          false
```

You can also print the current bearer token for one-off debugging:

```bash
st auth token
```

Optional but useful on day one:

```bash
st completion install
```

## Command Overview

Every command supports `--profile`, `--output table|json|csv`, `--compact`, and `--no-color`. Most list commands also support `--limit`, `--page`, `--fields`, and `--all` for autopagination.

| Command Group | Description |
|--------------|-------------|
| `st auth` | Login, logout, switch profiles, print token, whoami |
| `st customers` | List, get, create, update customers and contacts |
| `st jobs` | Book, list, get, update, cancel, and complete jobs |
| `st jobs equipment` | View and manage installed equipment attached to jobs |
| `st invoices` | List and get invoice records |
| `st estimates` | List, get, sell, and unsell estimates |
| `st estimate-templates` | List and get Sales estimate templates |
| `st proposal-templates` | List and get Sales proposal templates |
| `st proposal-types` | List Sales proposal type definitions |
| `st leads` | List, get, convert, and dismiss leads |
| `st bookings` | List, get, accept, and dismiss booking requests |
| `st memberships` | List memberships, types, and recurring services |
| `st appointments` | List, get, and set job appointment summaries |
| `st dispatch` | View dispatch board, capacity, teams, zones, and assign technicians |
| `st techs` | List and get technician profiles |
| `st employees` | List and get employee records |
| `st locations` | List, get, create, and update service locations |
| `st pricebook` | Browse services, materials, equipment, and categories |
| `st reporting` | List and run ServiceTitan reports |
| `st payroll` | View payrolls, gross pay, timesheets, and activity codes |
| `st timesheets` | List technician timesheets and activity types |
| `st calls` | Browse telecom call records |
| `st inventory` | View purchase orders, trucks, vendors, and warehouses |
| `st business-units` | List and get business unit records |
| `st job-types` | List and get job type definitions |
| `st revenue` | Revenue rollup with period shortcuts (day/week/month/year/ytd) |
| `st snapshot` | Daily ops briefing — jobs, revenue MTD, pipeline at a glance |
| `st api` | Raw API access (GET/POST/PUT/DELETE) with full auth and output rendering |
| `st completion` | Install shell tab completion for bash, zsh, or fish |

## Commands

### auth

Manage ServiceTitan profiles and credentials.

```bash
$ st auth login --profile branch-ops --env integration
Client ID: cid_test_01JQ7R4Q6A8G1H2N
Client Secret: ********************************
App Key: ak_test_01JQ7R6VDQW3M4TY
Tenant ID: 985798691
✓ Authenticated profile "branch-ops".
```

```bash
$ st auth status
Name        Environment  TenantId   Credentials  Default
acme      production   985798691  yes          true
branch-ops  integration  985798691  yes          false
```

```bash
$ st auth logout --profile branch-ops
✓ Removed profile "branch-ops".
```

### customers

Browse CRM customers, inspect a single record, and create or update customers safely.

```text
$ st customers list --help
USAGE
  $ st customers list [--output table|json|csv] [--profile <value>] [--color] [--compact] [--search <value>] [--active] [--page <value>] [--limit <value>] [--all] [--fields <value>]

FLAGS
  --search=<value>   Customer search string
  --active           Only include active customers
  --page=<value>     Page number to fetch (1-based)
  --limit=<value>    Maximum number of customers to return
  --all              Fetch all customer pages
  --fields=<value>   Comma-separated fields to include
```

```bash
$ st customers list --search "martinez" --limit 3
Id      Name                  Phone           Email                      Active  Created
403219  Martinez, Elena       602-555-0182    elena@desertmesa.co       true    2023-09-14T16:22:09Z
417004  Martinez, Carlos      602-555-0199    carlos.m@sunsetflow.com   true    2024-02-08T11:05:44Z
422771  Martinez Family HOA   480-555-0117    hoa@martinezgroves.org    true    2024-11-21T08:39:02Z
```

```bash
$ st customers get 403219
Field    Value
Id       403219
Name     Martinez, Elena
Phone    602-555-0182
Email    elena@desertmesa.co
Active   true
Created  2023-09-14T16:22:09Z
Address  1842 S Desert Willow Dr
City     Mesa
State    AZ
Zip      85209
```

```bash
$ st customers create --name "Harper Family" --phone "480-555-0104" --email "harper@example.com" --city "Gilbert" --state "AZ" --zip "85295" --dry-run
[DRY RUN] POST https://api.servicetitan.io/crm/v2/tenant/985798691/customers
Body:
{
  "name": "Harper Family",
  "phone": "480-555-0104",
  "email": "harper@example.com",
  "address": {
    "city": "Gilbert",
    "state": "AZ",
    "zip": "85295"
  }
}
```

### jobs

Inspect the operational core of the tenant: job queues, schedules, totals, and safe write operations.

```text
$ st jobs list --help
USAGE
  $ st jobs list [--output table|json|csv] [--profile <value>] [--color] [--compact] [--status <value>] [--date <value>] [--date-range <value>] [--equipment-ids <value>] [--page <value>] [--limit <value>] [--all] [--fields <value>]

FLAGS
  --status=<value>         Comma-separated job statuses
  --date=<value>           Exact date to filter by (YYYY-MM-DD)
  --date-range=<value>     Date range to filter by (YYYY-MM-DD..YYYY-MM-DD)
  --equipment-ids=<value>  Comma-separated installed equipment IDs
  --page=<value>           Page number to fetch (1-based)
  --limit=<value>          Maximum number of jobs to return
  --fields=<value>         Comma-separated fields to include
```

```bash
$ st jobs list --status Scheduled,InProgress --date 2026-03-26 --limit 4
Id      Status       Customer             Type                  Scheduled             Equipment Ids  Total
845102  Scheduled    Johnson Family       Precision Tune-Up     2026-03-26T09:00:00Z []             189
845118  InProgress   Parkview Dental      RTU Cooling Repair    2026-03-26T10:30:00Z [1001,1002]    1240
845131  Scheduled    Bell Residence       Water Heater Replace  2026-03-26T13:00:00Z []             0
845144  Scheduled    Copper State Suites  Plumbing Inspection   2026-03-26T15:30:00Z []             0
```

```bash
$ st jobs get 845118
Field         Value
Id            845118
Status        InProgress
Customer      Parkview Dental
Type          RTU Cooling Repair
Scheduled     2026-03-26T10:30:00Z
Total         1240
Summary       Rear rooftop package unit not cooling
Summary Of Work Replaced capacitor and verified startup
Business Unit Commercial HVAC
Technician    Ava Thompson
Created       2026-03-25T18:02:14Z
```

```bash
$ st jobs book --customer 403219 --type 117 --date 2026-03-29 --tech 52 --priority urgent --summary "No cooling - upstairs system down" --location 550912 --business-unit 14 --dry-run
[DRY RUN] POST https://api.servicetitan.io/jpm/v2/tenant/985798691/jobs
Body:
{
  "customerId": 403219,
  "jobTypeId": 117,
  "scheduledDate": "2026-03-29",
  "technicianId": 52,
  "priority": "Urgent",
  "summary": "No cooling - upstairs system down",
  "locationId": 550912,
  "businessUnitId": 14
}
```

```bash
$ st jobs equipment get 845118
Field         Value
Equipment Ids [1001,1002]
```

```bash
$ st jobs equipment attach 845118 --equipment-ids 1003 --dry-run
[DRY RUN] POST https://api.servicetitan.io/jpm/v2/tenant/985798691/jobs/845118/equipment
Body:
{
  "equipmentIds": [
    1003
  ]
}
```

### invoices

Review receivables, balances, and invoice detail from accounting.

```text
$ st invoices list --help
USAGE
  $ st invoices list [--output table|json|csv] [--profile <value>] [--color] [--compact] [--status paid|unpaid|void] [--page <value>] [--limit <value>] [--all] [--fields <value>]

FLAGS
  --status=<option>  Invoice status filter (paid, unpaid, void)
  --page=<value>     Page number to fetch (1-based)
  --limit=<value>    Maximum number of invoices to return
  --all              Fetch all invoice pages
  --fields=<value>   Comma-separated fields to include
```

```bash
$ st invoices list --status unpaid --limit 3
Id       Status  Customer             Total    Balance  Created
992410   unpaid  Bell Residence       412.50   412.50   2026-03-23T19:12:05Z
992417   unpaid  Parkview Dental      1240     620      2026-03-24T17:44:18Z
992422   unpaid  Copper State Suites  1880     1880     2026-03-25T20:11:40Z
```

```bash
$ st invoices get 992417
Field          Value
Id             992417
Status         unpaid
Customer       Parkview Dental
Total          1240
Balance        620
Created        2026-03-24T17:44:18Z
Job Id         845118
Invoice Number INV-104982
Due Date       2026-04-08
```

```bash
$ st invoices list --fields id,customer,total,balance --output csv
id,customer,total,balance
992410,Bell Residence,412.5,412.5
992417,Parkview Dental,1240,620
992422,Copper State Suites,1880,1880
```

### techs

List technicians and inspect the people behind the dispatch board.

```text
$ st techs list --help
USAGE
  $ st techs list [--output table|json|csv] [--profile <value>] [--color] [--compact] [--active] [--page <value>] [--limit <value>] [--all] [--fields <value>]

FLAGS
  --active           Only include active technicians
  --page=<value>     Page number to fetch (1-based)
  --limit=<value>    Maximum number of technicians to return
  --all              Fetch all technician pages
  --fields=<value>   Comma-separated fields to include
```

```bash
$ st techs list --active --limit 4
Id   Name             Phone         Email                        Active
52   Ava Thompson     602-555-0125  ava.thompson@example.com true
61   Luis Ortega      602-555-0141  lortega@example.com      true
77   Mia Campbell     480-555-0132  mcampbell@example.com    true
84   Jordan Reeves    480-555-0154  jreeves@example.com      true
```

```bash
$ st techs get 52
Field          Value
Id             52
Name           Ava Thompson
Phone          602-555-0125
Email          ava.thompson@example.com
Active         true
Business Unit  Residential HVAC
Employee Id    EMP-1042
```

```bash
$ st techs list --fields id,name,email --output json
[
  {
    "id": 52,
    "name": "Ava Thompson",
    "email": "ava.thompson@example.com"
  }
]
```

### memberships

Track active agreement revenue, filter by customer, and inspect membership types.

```bash
$ st memberships list --limit 3
Id      Type                 Customer           Status  Start        End          Recurring
51012   Comfort Club Gold    Harper Family      Active  2025-07-12   2026-07-11   true
51027   Plumbing Peace Plan  Bell Residence     Active  2025-10-02   2026-10-01   true
51043   Commercial Priority  Parkview Dental    Active  2026-01-15   2027-01-14   true
```

```bash
$ st memberships get 51012
Field              Value
Id                 51012
Type               Comfort Club Gold
Customer           Harper Family
Status             Active
Start              2025-07-12
End                2026-07-11
Recurring          true
Customer Id        403219
Location Id        550912
Price              29
Billing Frequency  Monthly
Created            2025-07-12T15:20:43Z
```

```bash
$ st memberships types --active
Id    Name                Duration  Price  Active
901   Comfort Club Gold   12        29     true
902   Plumbing Peace Plan 12        24     true
930   Commercial Priority 12        149    true
```

### estimates

Review open and sold estimates without leaving the terminal, then inspect Sales estimate/proposal templates when planning catalog cleanup.

```bash
$ st estimates list --status open --limit 3
Id      Status  Customer            Job     Total    Created
730118  open    Harper Family       845102  6850     2026-03-24T18:10:11Z
730141  open    Copper State Suites 845144  12400    2026-03-25T21:02:49Z
730155  open    Bell Residence      845131  980      2026-03-26T16:27:38Z
```

```bash
$ st estimates get 730118
Field         Value
Id            730118
Status        open
Customer      Harper Family
Job           845102
Total         6850
Created       2026-03-24T18:10:11Z
Name          3-ton heat pump replacement
Sold On
Dismissed On
Created By    Ava Thompson
```

```bash
$ st estimates list --job 845102 --fields id,status,total --output json
[
  {
    "id": 730118,
    "status": "open",
    "total": 6850
  }
]
```

### leads

Monitor lead flow and safely convert or dismiss leads.

```bash
$ st leads list --status open --limit 3
Id      Status  Customer           Campaign               Created
210411  open    Rivera Residence   Google Local Services  2026-03-26T14:05:10Z
210419  open    Mesa Animal Clinic Spring Tune-Up Email   2026-03-26T14:28:31Z
210427  open    Parkview Dental    Referral Program       2026-03-26T15:02:44Z
```

```bash
$ st leads get 210411
Field        Value
Id           210411
Status       open
Customer     Rivera Residence
Campaign     Google Local Services
Created      2026-03-26T14:05:10Z
Phone        480-555-0178
Email        service@riveraresidence.com
Assigned To  Intake Team
Source       website
```

```bash
$ st leads convert 210411 --dry-run
[DRY RUN] POST https://api.servicetitan.io/crm/v2/tenant/985798691/leads/210411/convert
Body:
{}
```

### bookings

Triage inbound booking requests from the tenant-facing bookings API.

```bash
$ st bookings list --status open --page 2 --limit 3
Id      Status  Customer           Source                  Created
310511  Open    Rivera Residence   Google Local Services   2026-03-26T14:05:10Z
310512  Open    Mesa Animal Clinic Website Widget          2026-03-26T14:28:31Z
310513  Open    Parkview Dental    Referral Program        2026-03-26T15:02:44Z
```

```bash
$ st bookings get 310511
Field     Value
Id        310511
Status    Open
Customer  Rivera Residence
Source    Google Local Services
Created   2026-03-26T14:05:10Z
Phone     480-555-0178
Email     service@riveraresidence.com
Address   1842 S Desert Willow Dr
Notes     Customer prefers text updates
```

```bash
$ st bookings dismiss 310511 --reason "Duplicate inquiry" --dry-run
[DRY RUN] PATCH https://api.servicetitan.io/crm/v2/tenant/985798691/bookings/310511
Body:
{
  "status": "Dismissed",
  "reason": "Duplicate inquiry"
}
```

```bash
$ st estimate-templates list --active Any --limit 2
Id   Name              Internal Name  Mode    Active  Business Unit Id  Total Price  Modified
101  IAQ Good          IAQ-Good       Static  true    42                499          2026-05-15T00:00:00Z
102  IAQ Better        IAQ-Better     Static  true    42                899          2026-05-15T00:00:00Z
```

```bash
$ st proposal-templates list --proposal-type-id 301
Id   Name               Status   Active  Proposal Type Id  Proposal Type Name  Modified
201  Standard Proposal  Publish  true    301               Residential         2026-05-15T00:00:00Z
```

```bash
$ st proposal-types list --active True
Id   Name         Type     Active  Is Default  Is System Default
301  Residential  Options  true    true        false
```

### pricebook

Search the catalog your field teams actually sell from: services, materials, and equipment.

```bash
$ st pricebook services --search "tune" --limit 3
Id    Name                       Price  Duration  Active
117   Precision Tune-Up          189    90        true
118   Premium AC Tune-Up         249    120       true
212   Commercial RTU Tune-Up     425    180       true
```

```bash
$ st pricebook materials --search "capacitor" --limit 3
Id     Name                     Price  Unit Cost  Active
4412   Dual Run Capacitor 45/5  189    42         true
4418   Dual Run Capacitor 40/5  179    39         true
4426   Start Capacitor Kit      129    24         true
```

```bash
$ st pricebook equipment --active --fields id,name,price --output json
[
  {
    "id": 8801,
    "name": "3 Ton Heat Pump 15.2 SEER2",
    "price": 6850
  }
]
```

### dispatch

Use dispatch-focused views for appointments, capacity, and assignment changes.

```bash
$ st dispatch board --date 2026-03-26
Appointment  Job     Tech           Start                End                  Status
401992       845102  Ava Thompson   2026-03-26 09:00     2026-03-26 10:30     Scheduled
401997       845118  Luis Ortega    2026-03-26 10:30     2026-03-26 12:00     InProgress
402011       845144  Mia Campbell   2026-03-26 15:30     2026-03-26 17:00     Scheduled
```

```bash
$ st dispatch capacity --date 2026-03-26
Business Unit       Available  Scheduled
Residential HVAC    6          18
Commercial HVAC     3          7
Plumbing            4          9
```

```bash
$ st dispatch assign --appointment 402011 --tech 84 --dry-run
[DRY RUN] POST https://api.servicetitan.io/dispatch/v2/tenant/985798691/appointment-assignments
Body:
{
  "appointmentId": 402011,
  "technicianId": 84
}
```

### payroll

`st payroll list` and `st payroll gross-pay` return one page of 50 rows by default.
Use `--page` to select a page, `--limit` to set the row limit and page size (1–5000),
or `--all` to follow up to 100 pages. If more pages remain at that boundary, the
command fails without printing a partial result. Dates include both UTC days.

```sh
st payroll list --technician 72 --from 2026-03-01 --to 2026-03-31 --all --output json
st payroll gross-pay --page 2 --limit 50 --output csv
```

Choose either `--employee` or `--technician` on `payroll list`. Each uses its own
Payroll v2 route and requires the corresponding read scope. ServiceTitan's
[payroll response](https://developer.servicetitan.io/docs/apis/tenant-payroll-v2/endpoints/Payrolls_GetList)
omits the monetary total. A missing total or gross pay amount appears as
`Unavailable` in tables, `null` in JSON and a blank CSV cell. A real zero stays zero.
The [gross pay item](https://developer.servicetitan.io/docs/apis/tenant-payroll-v2/endpoints/GrossPayItems_GetList)
field `grossPayItemType` appears under the existing `type` column.

### reporting

`st reporting run` returns up to 50 rows by default. Set `--limit` to request
more or fewer. Report commands read up to ten pages and wait at least a minute
between requests for the same report within one run. Narrow the date range
if the command reaches the page cap.

```bash
$ st reporting list
Category     Report                        Id
operations   Revenue by Technician         175
operations   Completed Jobs by Day         214
marketing    Leads by Campaign             308
```

```bash
$ st reporting run --category operations --report 175 --from 2026-03-01 --to 2026-03-31 --output json
{
  "data": [
    {
      "technician": "Ava Thompson",
      "completedRevenue": 84210.44,
      "completedJobs": 96
    },
    {
      "technician": "Luis Ortega",
      "completedRevenue": 73122.18,
      "completedJobs": 88
    }
  ]
}
```

```bash
$ st reporting run --category operations --report 214 --limit 10 --output csv
date,completedJobs,avgTicket
2026-03-20,18,612.44
2026-03-21,14,588.12
2026-03-22,11,540.09
```

### revenue

Revenue sums Report 175's `TotalRevenue` and `ConvertedJobs` across all pages.
Missing columns, invalid values or incomplete results fail the command.
`st snapshot` keeps the other metrics and reports `errors.revenue_mtd` in JSON.
With no converted jobs, the average is unavailable (JSON `null`, blank in CSV).

```text
$ st revenue --help
USAGE
  $ st revenue [--output table|json|csv] [--profile <value>] [--color] [--compact] [--period day|week|month|year|ytd] [--from <value>] [--to <value>]

FLAGS
  --period=<option>  [default: month] Revenue period
  --from=<value>     Start date (YYYY-MM-DD)
  --to=<value>       End date (YYYY-MM-DD)
  --output=<option>  Output format
  --compact          Trim output for scripts and AI agents
```

```bash
$ st revenue --period month
Revenue Summary — March 2026
Metric         Value
Total Revenue  $248,421.72
Total Jobs     312
Avg Job Value  $796.22
Date Range     Mar 1 - Mar 26, 2026
```

```bash
$ st revenue --period ytd --output json
{
  "avg_job_value": 802.51,
  "from": "2026-01-01",
  "period": "ytd",
  "to": "2026-03-26",
  "total_jobs": 2316,
  "total_revenue": 1850603.16
}
```

```bash
$ st revenue --from 2026-03-01 --to 2026-03-15 --compact
{"avg_job_value":784.37,"from":"2026-03-01","period":"month","to":"2026-03-15","total_jobs":177,"total_revenue":138833.49}
```

### snapshot

Get the daily operations briefing your team cares about first thing in the morning.

```bash
$ st snapshot
Snapshot — March 26, 2026
Operations
Metric          Value
Jobs Today      22
Jobs This Week  87
Revenue MTD     $248,421.72
Pipeline
Metric              Value
Open Estimates      14
Active Memberships  1287
Open Leads          7
```

```bash
$ st snapshot --date 2026-03-25 --output json
{
  "date": "2026-03-25",
  "jobs_today": 19,
  "jobs_this_week": 81,
  "revenue_mtd": 240181.54,
  "open_estimates": 13,
  "active_memberships": 1285,
  "open_leads": 8
}
```

```bash
$ st snapshot --compact
{"date":"2026-03-26","jobs_today":22,"jobs_this_week":87,"revenue_mtd":248421.72,"open_estimates":14,"active_memberships":1287,"open_leads":7}
```

### api

For anything not covered yet by a named command, call the raw API directly while still reusing auth, profiles, and output rendering.

```bash
$ st api get /crm/v2/tenant/{tenant}/customers --params "page=1,pageSize=2" --output json
[
  {
    "id": 403219,
    "name": "Martinez, Elena"
  },
  {
    "id": 417004,
    "name": "Martinez, Carlos"
  }
]
```

```bash
$ st api post /crm/v2/tenant/{tenant}/customers --body '{"name":"Greenway Fitness","phone":"602-555-0190","email":"ops@greenwayfit.com"}' --yes
Field    Value
Id       430221
Name     Greenway Fitness
Phone    602-555-0190
Email    ops@greenwayfit.com
```

```bash
$ st api delete /crm/v2/tenant/{tenant}/tags/118 --yes
✓ DELETE request succeeded.
```

### completion

Install shell completion when you want faster CLI navigation and flag discovery.

```bash
$ st completion install --shell zsh
✓ Installed zsh completion at ~/.zshrc
```

## For AI Agents

The CLI includes first-class support for AI agent consumption:

```bash
# Enable compact output
export ST_AGENT_MODE=1

# Get revenue data as JSON
st revenue --from 2025-01-01 --to 2025-12-31 --json

# Daily ops snapshot
st snapshot --json

# Pipe to your agent
st customers list --all --json | your-agent process
```

The intelligence layer exists to minimize overhead for agents. A generic MCP integration often needs large tool schemas, endpoint descriptions, and follow-up discovery calls before the model can answer a simple ops question. The CLI avoids that by pushing the business question into the command name itself.

```bash
$ st revenue --period ytd --compact
{"avg_job_value":802.51,"from":"2026-01-01","period":"ytd","to":"2026-03-26","total_jobs":2316,"total_revenue":1850603.16}

$ st snapshot --compact
{"date":"2026-03-26","jobs_today":22,"jobs_this_week":87,"revenue_mtd":248421.72,"open_estimates":14,"active_memberships":1287,"open_leads":7}
```

These payloads are zero-schema output:

- No endpoint discovery round-trip
- No large tool definition injected into the prompt
- No empty arrays, null-heavy objects, or audit metadata when `--compact` or `ST_AGENT_MODE=1` is set
- A single command produces exactly the slice of business context an agent needs

```bash
$ st jobs list --status Scheduled --limit 2 --output json | jq '.[].id'
845102
845131

$ st snapshot --output json | jq '{date, jobs_today, revenue_mtd}'
{
  "date": "2026-03-26",
  "jobs_today": 22,
  "revenue_mtd": 248421.72
}
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ST_PROFILE` | Override the active profile | First profile |
| `ST_OUTPUT` | Default output format: `table`, `json`, or `csv` | `table` |
| `ST_AGENT_MODE` | Set to `1` for compact JSON output optimized for AI agent consumption | `0` |
| `ST_TIMEZONE` | IANA timezone for date-aware queries (e.g., `America/New_York`) | System timezone |
| `ST_NO_COLOR` | Disable colorized terminal output | — |
| `ST_ENVIRONMENT` | Override stored environment at runtime | — |
| `ST_TENANT_ID` | Override tenant ID at runtime | — |
| `ST_APP_KEY` | Override app key at runtime | — |
| `ST_CONFIG_DIR` | Use a non-default config directory | `~/.config/st` |
| `ST_CLIENT_ID` | ServiceTitan OAuth client ID (overrides stored credentials) | — |
| `ST_CLIENT_SECRET` | ServiceTitan OAuth client secret (overrides stored credentials) | — |
| `ST_TIMEOUT` | Global request timeout in milliseconds | `30000` |

> **Security note:** When `ST_CLIENT_ID` and `ST_CLIENT_SECRET` are set, they take precedence over credentials stored in the OS keychain. Use environment variables for CI/CD pipelines; use `st auth login` for interactive use.

Example overrides:

```bash
ST_PROFILE=acme-int st jobs list --status Scheduled
ST_OUTPUT=json st customers list --limit 5
ST_ENVIRONMENT=integration st revenue --period month
```

## Architecture / How It Works

See [ARCHITECTURE.md](ARCHITECTURE.md) for an overview of the project structure, module layout, auth flow, and output rendering pipeline.

## Output Formats

Choose the renderer that matches the job:

- `--output table` for interactive terminal work.
- `--output json` for `jq`, scripts, agents, and downstream tooling.
- `--output csv` for exports into spreadsheets or BI pipelines.

Field projection keeps large responses focused:

```bash
st jobs list --date-range 2026-03-01..2026-03-31 --fields id,status,customer,total --output csv
```

Compact mode removes dead weight from responses:

```bash
st techs list --fields id,name,email --output json --compact
```

Common combinations:

```bash
st customers list --output json
st invoices list --fields id,customer,total,balance --output csv
st revenue --period ytd --compact
```

## Escape Hatch

Named commands cover the common workflows. When you need something obscure or newly released, use the raw API verbs:

```bash
st api get /crm/v2/tenant/{tenant}/customers --params "page=1,pageSize=50"
st api post /crm/v2/tenant/{tenant}/customers --body '{"name":"Acme Mechanical"}' --yes
st api put /crm/v2/tenant/{tenant}/customers/403219 --body '{"phone":"602-555-0199"}' --yes
st api delete /crm/v2/tenant/{tenant}/tags/118 --yes
```

Mutation commands prompt on stderr unless you pass `--yes`. The prompt shows the method,
environment host, resolved path and serialized query. Use `--dry-run` to preview that
target and the request body without sending anything, even with `--yes`. Previews may
contain your input, so handle them as you would the request itself.

With `--json`, `--output json` or `--output csv`, stdout contains only the result.
Bodyless successes return `{"success":true}` or a CSV `success` column. Dry runs return
`dryRun`, `method`, `url` and the supplied `body`. Declining a prompt sends nothing
and leaves stdout empty.

The escape hatch still gives you:

- Stored auth and profile selection.
- `{tenant}` substitution against the active profile.
- Table, JSON, or CSV output formatting when the response is record-like.

## Configuration

Profiles live in `~/.config/st/config.json` by default. Secrets do not: client credentials are stored separately in the OS keychain. The config file tracks the default profile, output settings, color preference, compact mode, and non-secret profile metadata such as `tenantId`, `appKey`, and `environment`.

Typical setup:

```bash
st auth login --profile acme-prod --env production
st auth login --profile acme-int --env integration
st --profile acme-int snapshot
```

Supported environments:

- `production` for live tenant access.
- `integration` for sandbox and pre-production workflows.

## Contributing

Issues and pull requests are welcome at [github.com/montrellcruse/servicetitan-cli](https://github.com/montrellcruse/servicetitan-cli). If you are working on the CLI locally, the standard validation loop is:

```bash
npm run typecheck
npm run lint
npm test
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for full contribution guidelines, branch conventions, and commit format.

## Security

For security disclosures, see [SECURITY.md](SECURITY.md).

## License

MIT
