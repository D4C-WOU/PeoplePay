# PeoplePay360 frontend

Next.js App Router workspace for the Django REST API in `../backend`. Sign in with a Django username and password. The UI uses live records and bundles DM Sans locally.

## Run locally

Start Django with a configured PostgreSQL database using the repository setup guide. The client defaults to `http://localhost:8000/api`. To change it, set `NEXT_PUBLIC_API_URL` in `.env.local` before starting or building Next.js. Include the `/api` path.

Use Node.js 22.18+ and npm from this directory.

```sh
npm ci
npm run dev
```

Open [PeoplePay360](http://localhost:3000). The signed-in role determines the landing screen.

| Django role | Workspace |
| --- | --- |
| Employee | Own profile, attendance and time-off history |
| HR manager | People reports, employees, contracts, schedules, attendance and leave |
| HR payroll user | HR tools plus payroll reporting and read-only payroll records and rules |
| HR payroll manager | HR tools, salary configuration, pay run processing and payslips |
| Admin | Payroll manager tools plus role and active-status changes for existing users |

## Workflows

- Open an employee card or list row to edit the profile or follow a related-record count. An employee requires an existing user account. Admins can select an account. Other HR users need its numeric ID.
- Time off includes requests, allocations and type settings. Open a pending row to approve or refuse it. Requests use calendar dates. Allocation creation uses a calendar year.
- Work schedules allow editing existing days. Add new day records in Django admin. Schedule changes use separate API requests, so refresh and check the saved days after a failed update.
- Payroll managers choose the salary structure and dates, then explicitly select employees before creating a draft. Only one contract may cover the whole period and it must be active and match the structure.
- For a local demo, check the seeded Basic Salary formula in Payroll → Salary rules. The current Django calculator recognizes `BASIC` as the contract base, while the seed sets `BASE_SALARY`. Computation fails with that seed value.
- Open a run to compute, review warnings, validate and mark paid. The final action updates status only. Open any payslip to print or save PDF in the browser.
- Times use Asia/Kolkata. Reports display aggregate payroll amounts in INR. Individual payslips use the recorded currency.

## Check changes

```sh
npm test
npm run lint
npx tsc --noEmit
npm run build
```

Tests use Node's built-in test runner and do not write to Django. Use a disposable seeded database for manual workflow checks. Confirm that Continue creates no pay run, only selected employees receive payslips, approved leave changes the corresponding balance, and an employee cannot navigate to payroll.
