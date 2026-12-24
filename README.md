# PeoplePay360 — HR & Payroll Management Platform

**PeoplePay360** is an integrated Human Resources and Payroll Management platform developed as a **hackathon project**. It brings employee records, contracts, working schedules, attendance, time off, salary configuration, payroll processing, payslips, and HR/payroll reporting into one connected workflow.

The project was built collaboratively: **Nand Joshi contributed to backend development**, while the frontend was developed by **Vedant Trivedi**.

> **Project context:** The hackathon problem statement focused on building an end-to-end HR and payroll workflow—not just separate employee CRUD screens. The central employee record connects contracts and schedules with attendance and leave activity; configurable salary structures and rules then drive payrun calculations and payslip generation.

---

## At a glance

- **Project type:** Hackathon project / working software prototype
- **Repository:** [D4C-WOU/PeoplePay](https://github.com/D4C-WOU/PeoplePay)
- **Backend:** Python, Django, Django REST Framework
- **Database:** PostgreSQL
- **Authentication:** JWT with role-based access control
- **Frontend:** Next.js and React
- **My contribution:** Backend development

---

## Application preview

The following screenshots show selected application workflows. They are stored in [`assets/`](assets/).

### 1. HR and payroll dashboard

The dashboard brings together payroll, employee, attendance, leave, and department-level information.

![PeoplePay360 dashboard](assets/dashboard-overview.png)

### 2. Employee management

Employee records act as the central reference for related HR and payroll information.

![Employee directory](assets/employee-directory.png)

### 3. Contract management

Contracts capture employment terms, salary, work schedules, salary structures, and contract status.

![Contract management](assets/contract-management.png)

### 4. Attendance tracking

Attendance records include employee, date, schedule, status, check-in/check-out, expected hours, worked hours, and overtime.

![Attendance tracking](assets/attendance-entry.png)

### 5. Time-off management

The application includes leave allocations and configurable time-off types.

![Leave allocations](assets/leave-allocations.png)

![Time-off types](assets/leave-types.png)

### 6. Payroll processing

A payrun is configured for a payroll period and salary structure, after which eligible employees can be selected for processing.

![Payrun setup](assets/payrun-setup.png)

![Payrun employee selection](assets/payrun-employee-selection.png)

### 7. Configurable salary rules

Salary components can use fixed, percentage-based, or formula-based calculations, with sequence ordering and dependencies.

![Salary rules](assets/salary-rules.png)

### 8. Payslip generation

Payslips preserve the salary breakdown, including earnings, deductions, gross salary, and net salary.

![Payslip breakdown](assets/payslip-breakdown.png)

### 9. User access

The application includes role-based user access for different HR and payroll responsibilities.

![User access](assets/user-access.png)

---

## The problem

HR and payroll operations depend on information that is closely related but often maintained in separate records. Payroll needs to use the contract that applies to the selected period; attendance depends on working schedules; leave balances depend on allocations and approved requests; and salary calculations must turn configured earnings and deductions into understandable payslips.

The hackathon challenge was to connect these operations into a coherent workflow, with the employee record serving as the central point of reference.

## What the platform covers

### Human resource management

- Employee profiles and employment information
- Department and manager associations
- Work schedule assignment
- Employment contracts and contract history
- Employee status management

### Working schedules and attendance

- Weekly work schedule configuration
- Daily attendance records
- Check-in and check-out tracking
- Expected and worked hours
- Overtime calculation
- Attendance status and correction information

### Time-off management

- Configurable time-off types
- Employee leave allocations
- Time-off requests
- Approval and rejection workflows
- Remaining leave balance tracking
- Allocation updates for approved leave

### Salary configuration and payroll

- Salary structures containing configurable salary rules
- Fixed, percentage-based, and formula-based rule methods
- Salary categories for basic pay, allowances, gross salary, deductions, and net salary
- Rule sequence ordering and dependencies
- Payroll period and payrun management
- Employee selection for payruns
- Gross, deduction, and net salary calculations
- Payslip records and salary-line snapshots
- PDF payslip generation

### Reporting and access management

- HR and payroll dashboard
- Employee, attendance, leave, and payroll summaries
- Department information and monthly salary trends
- JWT-based authentication
- Role-based access control
- Employee self-service access

---

## My contribution — Backend development

I primarily contributed to the backend implementation of PeoplePay360.

My work focused on the server-side functionality that supports the platform's HR and payroll workflows:

- Developing REST APIs using Django REST Framework.
- Structuring backend functionality into Django applications around business domains.
- Working with PostgreSQL for relational data storage and model relationships.
- Implementing JWT authentication and role-based permissions.
- Building backend functionality for employee, contract, attendance, and time-off workflows.
- Implementing salary structures, salary rules, payroll calculations, payruns, and payslip functionality.
- Supporting dashboard data aggregation and PDF payslip generation.
- Separating reusable business logic into service modules and API request handling into DRF views and serializers.

**Frontend contribution:** The frontend was developed by my collaborator, who worked on the user-facing application and its workflows.

> Replace this sentence with your collaborator's name and profile link before publishing: **Frontend development — [Collaborator Name](https://www.linkedin.com/)**.

---

## Technology stack

| Area                    | Technology                       |
| ----------------------- | -------------------------------- |
| Backend language        | Python 3.13                      |
| Backend framework       | Django 5.2                       |
| API development         | Django REST Framework            |
| Database                | PostgreSQL 18                    |
| Authentication          | Django REST Framework Simple JWT |
| CORS                    | Django CORS Headers              |
| PDF generation          | ReportLab                        |
| Automated testing       | Pytest, Pytest-Django            |
| Frontend                | Next.js, React                   |
| Optional infrastructure | Redis, Celery                    |

Redis and Celery are optional and are not required for the documented core backend workflow.

---

## Backend architecture

The backend uses a modular Django application structure. Each application is responsible for a specific business domain, while service modules contain reusable business logic.

```text
backend/
├── api/          # API views, serializers, permissions and dashboard
├── attendance/   # Attendance records and calculations
├── contracts/    # Employment contracts and contract logic
├── employees/    # Employee and department records
├── payroll/      # Salary structures, rules, payruns and payslips
├── reports/      # Reporting functionality
├── time_off/     # Leave types, allocations and requests
├── users/        # Custom user model and user-related logic
├── config/       # Django settings and URL configuration
├── manage.py
├── pytest.ini
└── requirements.txt
```

### Separation of responsibilities

| Layer              | Responsibility                           |
| ------------------ | ---------------------------------------- |
| Django models      | Database structure and relationships     |
| Service modules    | Reusable business logic and calculations |
| DRF serializers    | Input validation and data serialization  |
| DRF views          | API request and response handling        |
| Permission classes | Authentication and authorization rules   |
| Django migrations  | Database schema changes                  |

The implementation uses Django's application structure and built-in capabilities rather than introducing unnecessary architectural layers.

---

## Important backend workflows

### Payroll calculation

```text
Employee
   |
   v
Applicable Contract
   |
   v
Salary Structure
   |
   v
Ordered Salary Rules
   |
   v
Calculated Salary Components
   |
   v
Gross Salary
   |
   v
Deductions
   |
   v
Net Salary
   |
   v
Payslip
```

A payrun represents a payroll cycle for a defined period. Employees are selected for the payrun, payroll is calculated using the applicable contract and configured salary rules, and payslips preserve the resulting salary lines.

### Business rules and data consistency

The backend enforces business rules in application logic, including:

- Contract date-range validation and prevention of overlapping contracts for an employee.
- Selection of the contract applicable to the payroll period.
- Required calculation data for salary rules.
- Percentage rules requiring a base rule.
- Formula rules requiring a formula.
- Salary rules executing in configured sequence order.
- Decimal arithmetic for monetary calculations.
- Attendance checkout validation against check-in time.
- Time-off date-range validation and allocation updates for approved requests.
- Preservation of payroll calculation details in payslip records.

---

## Authentication and role-based access control

The backend uses JWT authentication through Django REST Framework Simple JWT.

| Role                 | Access summary                                                                    |
| -------------------- | --------------------------------------------------------------------------------- |
| `EMPLOYEE`           | Employee self-service access                                                      |
| `HR_MANAGER`         | HR management operations                                                          |
| `HR_PAYROLL_USER`    | HR access plus payrun and payslip operations; read access to salary configuration |
| `HR_PAYROLL_MANAGER` | Broader HR and payroll management, including payroll configuration                |
| `ADMIN`              | Full system access and user administration                                        |

Authenticated API requests use the Bearer token scheme:

```http
Authorization: Bearer <access-token>
```

### Authentication endpoints

| Method | Endpoint             | Purpose                            |
| ------ | -------------------- | ---------------------------------- |
| `POST` | `/api/auth/login/`   | Authenticate and obtain JWT tokens |
| `POST` | `/api/auth/refresh/` | Refresh an access token            |

---

## API overview

The main API route groups are:

| Endpoint                     | Functionality              |
| ---------------------------- | -------------------------- |
| `/api/auth/`                 | Authentication             |
| `/api/departments/`          | Department management      |
| `/api/employees/`            | Employee management        |
| `/api/work-schedules/`       | Work schedules             |
| `/api/work-schedule-days/`   | Schedule day configuration |
| `/api/contracts/`            | Employment contracts       |
| `/api/attendance/`           | Attendance records         |
| `/api/time-off-types/`       | Time-off configuration     |
| `/api/time-off-allocations/` | Leave allocations          |
| `/api/time-off-requests/`    | Leave requests             |
| `/api/salary-structures/`    | Salary structures          |
| `/api/salary-rules/`         | Salary rules               |
| `/api/payruns/`              | Payroll processing cycles  |
| `/api/payslips/`             | Employee payslips          |
| `/api/dashboard/`            | Aggregated dashboard data  |

The dashboard endpoint is:

```http
GET /api/dashboard/
```

It returns aggregated employee, payroll, attendance, time-off, department, and monthly salary trend information.

---

## Getting started — Backend

### Prerequisites

- Python 3.13
- PostgreSQL 18
- Git

### 1. Clone the repository

```bash
git clone https://github.com/D4C-WOU/PeoplePay.git
cd PeoplePay/backend
```

### 2. Create and activate a virtual environment

**Windows PowerShell**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file inside the `backend/` directory:

```env
SECRET_KEY=replace-with-a-secure-development-key
DEBUG=True

DB_NAME=peoplepay360
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432

REDIS_URL=redis://127.0.0.1:6379/0
```

Create a PostgreSQL database named `peoplepay360` and ensure the connection values match your local configuration.

### 5. Apply migrations

```bash
python manage.py migrate
```

### 6. Create an administrator account

```bash
python manage.py createsuperuser
```

### 7. Start the backend server

```bash
python manage.py runserver
```

The local backend server runs at:

```text
http://127.0.0.1:8000/
```

Django Admin is available at:

```text
http://127.0.0.1:8000/admin/
```

### Frontend

The frontend is maintained in the repository's frontend directory. From the repository root:

```bash
cd frontend
npm install
npm run dev
```

Configure the frontend's API base URL to point to the running Django backend, using the environment-variable name expected by the frontend implementation.

---

## Testing and verification

The backend README records the following verification results:

```text
pytest -q
29 passed

python manage.py check
System check identified no issues
```

The documented test suite covers authentication, role-based permissions, employee and HR APIs, attendance, time off, salary structures and rules, payroll, payruns, payslips, and dashboard functionality.

These are the recorded backend verification results; rerun the test suite against the current repository state before relying on them as a fresh verification.

---

## Hackathon project and collaboration

PeoplePay360 was developed in response to a hackathon challenge to build an integrated HR and payroll platform. The work involved connecting related business entities and implementing an end-to-end operational flow from employee and HR records through payroll calculation and payslip generation.

The project was developed collaboratively:

- **Backend:** Nand Joshi
- **Frontend:** [Collaborator Name — add profile link]

The repository represents a hackathon project and demonstration system. It should not be presented as a production payroll service without further security, deployment, operational, and compliance work.

## Future improvements

Potential areas for further development include:

- Deployment with production-grade secrets and infrastructure.
- Expanded automated integration and end-to-end testing.
- More comprehensive audit trails and operational monitoring.
- Further validation of payroll edge cases and regional payroll requirements.
- Completion and verification of any additional delivery or notification workflows required by the original challenge.

---

## Repository

[View PeoplePay360 on GitHub](https://github.com/D4C-WOU/PeoplePay)

---

_Built collaboratively as a hackathon project._
