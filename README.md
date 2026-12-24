# PeoplePay360 — Integrated HR & Payroll Management Platform

**A collaborative full-stack hackathon project | Django REST Framework · PostgreSQL · Next.js**

PeoplePay360 is an integrated Human Resource and Payroll Management Platform designed to streamline the employee lifecycle — from employee onboarding and contract management to attendance tracking, leave administration, payroll processing, and payslip generation.

Developed as part of a hackathon challenge, the project focuses on solving practical HR and payroll problems through interconnected modules, structured business logic, configurable salary computation, and role-based access control.

Rather than treating HR operations as isolated CRUD functionalities, PeoplePay360 connects employee records, employment contracts, working schedules, attendance, leave allocations, and payroll into a unified workflow.

---

## The Problem

Traditional HR systems often manage employee information, attendance, leave, and payroll independently. This creates operational challenges:

- Employee contracts and salary information can become disconnected.
- Attendance exceptions and overtime require additional calculations.
- Leave balances must remain consistent with approved requests.
- Payroll calculations depend on the employee's applicable contract and salary structure.
- Payroll teams need to identify incomplete information and potential inconsistencies before processing payments.

**Our objective:** Build an integrated platform that connects these operations and supports a structured employee-to-payroll workflow.

## The Solution

PeoplePay360 brings these processes together through a centralized HR and Payroll platform.

The system connects employee master records with contracts and working schedules, tracks attendance and time-off activities, and uses configurable salary structures and salary rules to calculate payroll.

HR and payroll administrators can process payruns, review generated payslips, validate payroll records, track payment status, and generate downloadable PDF payslips.

A centralized dashboard aggregates operational information across departments, attendance, leave, and payroll to provide a consolidated view of organizational activity.

---

## Key Features

### 1. Employee & Organization Management
- Centralized employee profile management.
- Department and organizational structure management.
- Employee status and employment information tracking.
- Manager, job position, and work schedule assignments.
- Employee-related contract, attendance, and leave records.

### 2. Contract & Work Schedule Management
- Employee-linked employment contracts.
- Historical contract records.
- Contract validity and date-range validation.
- Period-specific contract selection for payroll processing.
- Configurable weekly working schedules.
- Automatic working-hour calculations based on schedule configuration.

### 3. Attendance Management
- Employee check-in and check-out records.
- Expected and actual working-hour calculations.
- Overtime tracking.
- Attendance status management, including present, absent, late, half-day, and leave.
- Attendance correction and exception handling.

### 4. Time-Off Management
- Configurable leave types and policies.
- Employee leave allocations and balances.
- Time-off request submission.
- Approval and rejection workflows.
- Automatic allocation updates when eligible leave requests are approved.
- Tracking of used and remaining leave balances.

### 5. Configurable Salary Structures & Rules

One of the core capabilities of PeoplePay360 is its configurable payroll calculation system.

Instead of relying entirely on hardcoded salary values, the platform supports salary structures containing individual salary rules.

Supported calculation methods:
- **Fixed:** Calculates a predefined monetary amount.
- **Percentage:** Calculates an amount based on a percentage.
- **Formula:** Evaluates supported arithmetic expressions and previously calculated salary components.

Salary rules support categories such as:
- Basic salary
- Allowances
- Gross salary
- Deductions
- Net salary

Rules are evaluated according to their configured sequence, allowing subsequent calculations to depend on previously computed components.

### 6. Payroll Processing & Payruns
- Payroll period and salary structure selection.
- Employee selection for individual payruns.
- Automated payroll computation.
- Gross salary, deductions, and net salary calculation.
- Payroll validation before finalization.
- Warnings for missing employee information and potential duplicate payslips.
- Payrun status tracking and historical records.

### 7. Payslip Generation & Distribution
- Individual employee payslip generation.
- Detailed salary component breakdowns.
- Historical payroll calculation snapshots.
- PDF payslip generation using ReportLab.
- Bulk payslip email distribution through the payroll workflow.

### 8. HR & Payroll Dashboard
A centralized dashboard aggregates information from multiple business modules.

It provides:
- Employee headcount and employment status.
- Total net salary paid and average salary.
- Generated payslip statistics.
- Attendance health and overtime summaries.
- Time-off request statistics and leave balances.
- Department-wise employee and salary expenditure.
- Monthly salary trends.
- Operational warnings and payroll-related alerts.

Dashboard data supports filtering by payroll period, department, and employee type.

---

## Technology Stack

The project uses a decoupled frontend and backend architecture.

| Layer | Technology |
|---|---|
| Frontend Framework | Next.js 16 |
| Frontend Library | React 19 |
| Frontend Language | TypeScript |
| Styling | Tailwind CSS 4 |
| UI Components | Base UI, shadcn/ui components |
| Icons | Lucide React |
| Backend Language | Python 3.13 |
| Backend Framework | Django 5.2 |
| API Development | Django REST Framework |
| Database | PostgreSQL 18 |
| Authentication | JWT (Simple JWT) |
| PDF Generation | ReportLab |
| Testing | Pytest, Pytest-Django |
| Database Management | Django ORM and Migrations |

---

## System Architecture

PeoplePay360 follows a modular backend architecture with a separate Next.js frontend.

The frontend handles the user-facing experience and communicates with the backend through REST APIs. The Django backend owns the application's business logic, authentication, authorization, database operations, and payroll calculations.

### High-Level Architecture

```text
                 PEOPLEPAY360
                      |
          +-----------+-----------+
          |                       |
     FRONTEND                  BACKEND
          |                       |
     Next.js 16              Django 5.2
     React 19                     |
     TypeScript            Django REST Framework
          |                       |
          +------ REST APIs ------+
                                  |
                         Business Logic Layer
                                  |
              +-------------------+------------------+
              |          |         |         |        |
          Employees  Contracts Attendance Time Off Payroll
              |          |         |         |        |
              +-------------------+------------------+
                                  |
                              PostgreSQL
                                  |
                         Persistent Data Layer
```

### Backend Module Organization

The backend is organized around individual business domains.

| Module | Responsibility |
|---|---|
| `employees/` | Employee profiles and organizational records |
| `contracts/` | Employment contracts and contract validation |
| `attendance/` | Attendance records and working-hour calculations |
| `time_off/` | Leave requests, allocations, and approval workflows |
| `payroll/` | Salary structures, salary rules, payruns, and payslips |
| `users/` | User accounts and authentication-related models |
| `api/` | REST API endpoints, serializers, permissions, and dashboard aggregation |
| `reports/` | Reporting functionality |
| `core/` | Shared utilities, pagination, and permissions |
| `config/` | Django settings and application configuration |

Business logic is separated into service modules wherever appropriate, keeping domain operations distinct from API request handling.

---

## Backend Engineering Highlights

The backend was designed around the business rules and relationships required by an HR and payroll application.

### 1. Period-Specific Contract Resolution

An employee may have multiple employment contracts over time. Payroll must use the contract applicable to the selected payroll period.

The backend validates contract date ranges and prevents overlapping contracts, helping ensure that payroll calculations use the correct employment terms.

### 2. Configurable Payroll Calculation Engine

Salary calculations are driven by configurable salary structures and ordered salary rules.

The calculation flow:

```text
Employee Contract
       |
       v
Salary Structure
       |
       v
Ordered Salary Rules
       |
       v
Salary Components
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
Payslip Generation
```

Monetary calculations use Python's `Decimal` type to maintain financial precision, with amounts rounded to two decimal places.

### 3. Payroll Validation & Historical Records

Payruns follow a processing lifecycle:

**Draft → Computed → Validated → Paid**

The system supports validation checks before payroll finalization and preserves payslip calculation details, including salary rule information and employee-related snapshots.

This helps retain the context behind previously generated payroll records.

### 4. Role-Based Access Control

The backend implements role-based authorization using custom Django REST Framework permission classes.

| Role | Access |
|---|---|
| Employee | Own employee information, attendance, and time-off functionality |
| HR Manager | Employee and HR operations |
| HR Payroll User | HR operations and payroll processing |
| HR Payroll Manager | Broader HR and payroll management |
| Admin | Full system access and user administration |

Permissions are enforced at the backend API level rather than relying solely on frontend navigation restrictions.

### 5. Employee Self-Service

Authenticated employees can access their own relevant employee, attendance, and time-off information.

The backend resolves the employee profile associated with the authenticated account and restricts access to the appropriate records.

### 6. Aggregated Dashboard APIs

The dashboard API combines information from employees, contracts, attendance, time-off, and payroll modules.

It supports period, department, and employee-type filters to provide consistent reporting across the platform.

---

## Core End-to-End Workflows

### Employee-to-Payslip Workflow

1. Create an employee profile and assign the relevant department.
2. Configure the employee's work schedule and employment contract.
3. Record attendance and working-hour information.
4. Configure salary structures and salary rules.
5. Create a payrun by selecting the payroll period and eligible employees.
6. Compute payroll using the applicable contracts and configured salary rules.
7. Review payslips and validation warnings.
8. Validate the payrun and update its payment status.
9. Generate PDF payslips and distribute them to employees.

### Leave Management Workflow

1. Configure time-off types and allocation policies.
2. Allocate leave to employees.
3. Employees submit time-off requests.
4. Authorized HR users review and approve or reject requests.
5. Approved requests update the corresponding leave allocations.
6. Updated leave information becomes available for HR reporting.

---

## API Overview

The backend exposes RESTful endpoints under `/api/`.

| Endpoint | Functionality |
|---|---|
| `/api/auth/` | Authentication |
| `/api/departments/` | Department management |
| `/api/employees/` | Employee management |
| `/api/work-schedules/` | Work schedule management |
| `/api/work-schedule-days/` | Schedule-day configuration |
| `/api/contracts/` | Contract management |
| `/api/attendance/` | Attendance operations |
| `/api/time-off-types/` | Leave type configuration |
| `/api/time-off-allocations/` | Leave allocations |
| `/api/time-off-requests/` | Leave requests |
| `/api/salary-structures/` | Salary structures |
| `/api/salary-rules/` | Salary calculation rules |
| `/api/payruns/` | Payroll batch processing |
| `/api/payslips/` | Payslip management |
| `/api/dashboard/` | Aggregated dashboard data |

### Authentication

The backend uses JWT authentication through Django REST Framework Simple JWT.

- `POST /api/auth/login/` — Obtain access and refresh tokens.
- `POST /api/auth/refresh/` — Refresh an access token.

Authenticated requests use:

```http
Authorization: Bearer <access-token>
```

---

## Getting Started

### Prerequisites

Install the following:

- Python 3.13
- Node.js and npm
- PostgreSQL 18
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/D4C-WOU/PeoplePay.git
cd PeoplePay
```

### 2. Backend Setup

Navigate to the backend:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the `backend/` directory.

```env
SECRET_KEY=your-django-secret-key
DEBUG=True

DB_NAME=peoplepay360
DB_USER=postgres
DB_PASSWORD=your-postgres-password
DB_HOST=localhost
DB_PORT=5432

REDIS_URL=redis://127.0.0.1:6379/0
```

Create a PostgreSQL database named `peoplepay360` and configure the credentials to match your environment.

**Important:** Use a secure secret key and appropriate production settings when deploying. Never commit real credentials or environment files.

### 4. Apply Database Migrations

```bash
python manage.py migrate
```

Create an administrator account:

```bash
python manage.py createsuperuser
```

### 5. Start the Backend

```bash
python manage.py runserver
```

The backend will be available at:

`http://127.0.0.1:8000/`

### 6. Frontend Setup

Open a separate terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend will be available at:

`http://localhost:3000/`

Ensure the frontend API configuration points to the running backend instance.

---

## Testing & Verification

The backend includes automated tests covering core application workflows and business logic.

Run the test suite:

```bash
pytest -q
```

Run Django's system checks:

```bash
python manage.py check
```

**Recorded backend verification:**
- 29 automated tests passed.
- Django system checks completed.
- Dashboard API manually verified using JWT authentication.

---

## Team Contributions

PeoplePay360 was developed collaboratively as a hackathon project, with responsibilities divided across the backend and frontend.

### Backend Development — Nand Joshi

Responsible for backend architecture and implementation, including:

- Designed and developed the Django backend using Django REST Framework.
- Implemented relational data models and database integration with PostgreSQL.
- Developed REST APIs for employee management, contracts, attendance, time-off, and payroll operations.
- Implemented JWT authentication and role-based access control.
- Developed payroll calculation logic using configurable salary structures and salary rules.
- Implemented payrun processing, payroll validation, and payslip generation.
- Developed attendance, working-hour, and leave-allocation business logic.
- Implemented aggregated dashboard APIs and employee self-service functionality.
- Worked on backend testing and verification.

### Frontend Development — Project Collaborator

Responsible for the frontend implementation, including:

- Developed the user-facing application using Next.js, React, and TypeScript.
- Implemented the HR and payroll dashboard and application navigation.
- Built interfaces for employee, contract, attendance, and time-off management.
- Developed payroll, payrun, and payslip user interfaces.
- Integrated the frontend with backend APIs.

---

## Project Context

**Project Type:** Collaborative Hackathon Project  
**Domain:** Human Resources & Payroll Management  
**Development Focus:** Full-Stack Application Development, Backend Engineering, Business Logic, and REST API Design.

PeoplePay360 was developed in response to a hackathon problem statement focused on building an integrated HR and Payroll solution.

The project provided an opportunity to work on practical software engineering challenges, particularly relational data modelling, business-rule implementation, payroll processing, authentication, and coordination between independently developed frontend and backend components.

---

## Future Improvements

Potential areas for further development include:

- More comprehensive automated frontend and integration testing.
- Enhanced payroll audit trails and reporting.
- Improved deployment and production infrastructure.
- Expanded employee self-service capabilities.
- More comprehensive security hardening and operational monitoring.
- Additional payroll configuration and reporting capabilities.

---

## Repository

**GitHub:** https://github.com/D4C-WOU/PeoplePay

---

*PeoplePay360 — Connecting HR operations and payroll through a unified platform.*
