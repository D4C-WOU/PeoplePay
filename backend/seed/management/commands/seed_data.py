from calendar import monthrange
from datetime import date, datetime, time, timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from attendance.models import AttendanceRecord
from attendance.services import update_attendance_hours
from contracts.models import Contract
from contracts.services import get_applicable_contract
from employees.models import Department, Employee, WorkSchedule, WorkScheduleDay
from payroll.models import (
    Payrun,
    Payslip,
    PayslipLine,
    SalaryRule,
    SalaryStructure,
)
from payroll.services import calculate_salary_rules
from time_off.models import TimeOffAllocation, TimeOffRequest, TimeOffType
from time_off.services import approve_time_off_request, reject_time_off_request
from users.models import User


DEMO_PASSWORD = "PeoplePay@123"


class Command(BaseCommand):
    help = "Create or update representative PeoplePay360 demo data."

    @transaction.atomic
    def handle(self, *args, **options):
        self.today = timezone.localdate()
        self.year = self.today.year
        self.period_start = self.today.replace(day=1)
        self.period_end = self.today.replace(
            day=monthrange(self.today.year, self.today.month)[1]
        )

        self.stdout.write("Starting PeoplePay360 seed data...")

        departments = self.seed_departments()
        schedules = self.seed_schedules()
        users = self.seed_users()
        employees = self.seed_employees(departments, schedules, users)
        structure = self.seed_salary_data()
        self.seed_contracts(employees, structure)
        self.seed_attendance(employees)
        leave_types = self.seed_time_off()
        self.seed_allocations(employees, leave_types, users["neha"])
        self.seed_time_off_requests(employees, leave_types, users["neha"])
        self.seed_payroll(employees, structure)

        self.stdout.write(
            self.style.SUCCESS("PeoplePay360 seed data created successfully.")
        )

    def seed_departments(self):
        departments = {}
        data = [
            ("ENG", "Engineering"),
            ("HR", "Human Resources"),
            ("FIN", "Finance"),
            ("SALES", "Sales"),
            ("OPS", "Operations"),
        ]

        for code, name in data:
            department, _ = Department.objects.update_or_create(
                code=code,
                defaults={
                    "name": name,
                    "description": f"{name} department",
                    "is_active": True,
                },
            )
            departments[code] = department

        return departments

    def seed_schedules(self):
        schedule_data = {
            "standard": {
                "name": "Standard 5 Day",
                "description": "Monday to Friday, 9 AM to 5:30 PM",
                "start": time(9, 0),
                "end": time(17, 30),
                "break_minutes": 60,
            },
            "flexible": {
                "name": "Flexible 5 Day",
                "description": "Monday to Friday, 10 AM to 6:30 PM",
                "start": time(10, 0),
                "end": time(18, 30),
                "break_minutes": 60,
            },
            "part_time": {
                "name": "Part Time 5 Day",
                "description": "Monday to Friday, 9 AM to 2 PM",
                "start": time(9, 0),
                "end": time(14, 0),
                "break_minutes": 30,
            },
        }
        weekdays = [
            WorkScheduleDay.DayOfWeek.MONDAY,
            WorkScheduleDay.DayOfWeek.TUESDAY,
            WorkScheduleDay.DayOfWeek.WEDNESDAY,
            WorkScheduleDay.DayOfWeek.THURSDAY,
            WorkScheduleDay.DayOfWeek.FRIDAY,
        ]
        schedules = {}

        for code, values in schedule_data.items():
            schedule, _ = WorkSchedule.objects.update_or_create(
                name=values["name"],
                defaults={
                    "description": values["description"],
                    "is_active": True,
                },
            )
            for day in weekdays:
                WorkScheduleDay.objects.update_or_create(
                    work_schedule=schedule,
                    day_of_week=day,
                    defaults={
                        "start_time": values["start"],
                        "end_time": values["end"],
                        "break_minutes": values["break_minutes"],
                    },
                )
            schedules[code] = schedule

        return schedules

    def seed_users(self):
        user_data = [
            ("admin", "PeoplePay", "Administrator", User.Role.ADMIN),
            ("neha", "Neha", "Mehta", User.Role.HR_MANAGER),
            ("karan", "Karan", "Desai", User.Role.HR_PAYROLL_MANAGER),
            ("priya", "Priya", "Kapoor", User.Role.HR_PAYROLL_USER),
            ("aarav", "Aarav", "Patel", User.Role.EMPLOYEE),
            ("riya", "Riya", "Shah", User.Role.EMPLOYEE),
            ("dev", "Dev", "Joshi", User.Role.EMPLOYEE),
            ("ishita", "Ishita", "Rao", User.Role.EMPLOYEE),
            ("arjun", "Arjun", "Malhotra", User.Role.EMPLOYEE),
            ("kavya", "Kavya", "Iyer", User.Role.EMPLOYEE),
            ("rohan", "Rohan", "Shah", User.Role.EMPLOYEE),
            ("ananya", "Ananya", "Desai", User.Role.EMPLOYEE),
            ("vivaan", "Vivaan", "Mehta", User.Role.EMPLOYEE),
            ("meera", "Meera", "Patel", User.Role.EMPLOYEE),
            ("siddharth", "Siddharth", "Rao", User.Role.EMPLOYEE),
        ]
        users = {}

        for username, first_name, last_name, role in user_data:
            user, _ = User.objects.update_or_create(
                username=username,
                defaults={
                    "email": f"{username}@peoplepay360.com",
                    "first_name": first_name,
                    "last_name": last_name,
                    "role": role,
                    "is_active": True,
                    "is_staff": username == "admin",
                    "is_superuser": username == "admin",
                },
            )
            user.set_password(DEMO_PASSWORD)
            user.save(
                update_fields=[
                    "email",
                    "first_name",
                    "last_name",
                    "role",
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "password",
                ]
            )
            users[username] = user

        return users

    def seed_employees(self, departments, schedules, users):
        employee_data = [
            ("EMP001", "aarav", "Senior Software Engineer", "ENG", "standard", "FULL_TIME", "2025-01-06", "9876500001", "Karan Desai"),
            ("EMP002", "riya", "Software Engineer", "ENG", "standard", "FULL_TIME", "2025-02-10", "9876500002", "Aarav Patel"),
            ("EMP003", "dev", "Software Engineer", "ENG", "flexible", "FULL_TIME", "2025-03-17", "9876500003", "Aarav Patel"),
            ("EMP004", "ishita", "HR Specialist", "HR", "flexible", "FULL_TIME", "2024-07-01", "9876500004", "Neha Mehta"),
            ("EMP005", "arjun", "HR Operations Executive", "HR", "standard", "FULL_TIME", "2025-05-12", "9876500005", "Neha Mehta"),
            ("EMP006", "kavya", "Financial Analyst", "FIN", "standard", "FULL_TIME", "2024-11-18", "9876500006", "Priya Kapoor"),
            ("EMP007", "rohan", "Sales Manager", "SALES", "standard", "FULL_TIME", "2023-08-21", "9876500007", "Neha Mehta"),
            ("EMP008", "ananya", "Account Executive", "SALES", "part_time", "PART_TIME", "2025-06-02", "9876500008", "Rohan Shah"),
            ("EMP009", "vivaan", "Operations Lead", "OPS", "standard", "FULL_TIME", "2024-02-05", "9876500009", "Neha Mehta"),
            ("EMP010", "meera", "Operations Coordinator", "OPS", "part_time", "PART_TIME", "2025-08-04", "9876500010", "Vivaan Mehta"),
            ("EMP011", "siddharth", "QA Engineer", "ENG", "standard", "CONTRACT", "2026-01-12", "9876500011", "Aarav Patel"),
            ("EMP012", "priya", "Payroll Analyst", "FIN", "flexible", "FULL_TIME", "2023-04-17", "9876500012", "Karan Desai"),
            ("EMP013", "karan", "HR Payroll Manager", "FIN", "standard", "FULL_TIME", "2022-06-13", "9876500013", "Neha Mehta"),
            ("EMP014", "neha", "HR Manager", "HR", "standard", "FULL_TIME", "2022-01-10", "9876500014", "PeoplePay Administrator"),
            ("EMP015", "admin", "People Operations Director", "OPS", "standard", "FULL_TIME", "2021-01-04", "9876500015", None),
        ]
        manager_by_name = {
            "Aarav Patel": "EMP001",
            "Karan Desai": "EMP013",
            "Neha Mehta": "EMP014",
            "Priya Kapoor": "EMP012",
            "Rohan Shah": "EMP007",
            "Vivaan Mehta": "EMP009",
        }
        employees = {}

        for (
            employee_number,
            username,
            job_title,
            department_code,
            schedule_code,
            employee_type,
            hire_date,
            phone,
            _manager_name,
        ) in employee_data:
            employee, _ = Employee.objects.update_or_create(
                employee_number=employee_number,
                defaults={
                    "user": users[username],
                    "first_name": users[username].first_name,
                    "last_name": users[username].last_name,
                    "job_title": job_title,
                    "department": departments[department_code],
                    "work_schedule": schedules[schedule_code],
                    "employee_type": employee_type,
                    "status": Employee.Status.ACTIVE,
                    "hire_date": date.fromisoformat(hire_date),
                    "phone": phone,
                    "address": "Bengaluru, Karnataka, India",
                    "emergency_contact_name": "PeoplePay Demo Contact",
                    "emergency_contact_phone": "9888800000",
                    "bank_name": "HDFC Bank",
                    "bank_account_number": f"501000{employee_number[-3:]}001",
                    "bank_ifsc": "HDFC0001234",
                },
            )
            employees[employee_number] = employee

        # Resolve managers in a second pass so every manager is a persisted profile.
        for employee_number, *_rest in employee_data:
            manager_name = next(
                row[8] for row in employee_data if row[0] == employee_number
            )
            employee = employees[employee_number]
            employee.manager = employees.get(manager_by_name.get(manager_name))
            employee.save(update_fields=["manager"])

        return employees

    def seed_salary_data(self):
        structure, _ = SalaryStructure.objects.update_or_create(
            code="MONTHLY-INR",
            defaults={
                "name": "Monthly Salary - INR",
                "description": "Demo monthly payroll structure calculated by the salary engine",
                "currency": "INR",
                "is_active": True,
            },
        )
        rules = [
            ("BASIC", "Basic Salary", SalaryRule.Category.BASIC, 10, SalaryRule.CalculationType.FORMULA, None, None, "BASE_SALARY", ""),
            ("HRA", "House Rent Allowance", SalaryRule.Category.ALLOWANCE, 20, SalaryRule.CalculationType.PERCENTAGE, None, Decimal("20"), "", "BASIC"),
            ("GROSS", "Gross Salary", SalaryRule.Category.GROSS, 30, SalaryRule.CalculationType.FORMULA, None, None, "BASIC + HRA", ""),
            ("PF", "Provident Fund", SalaryRule.Category.DEDUCTION, 40, SalaryRule.CalculationType.PERCENTAGE, None, Decimal("12"), "", "BASIC"),
            ("NET", "Net Salary", SalaryRule.Category.NET, 50, SalaryRule.CalculationType.FORMULA, None, None, "GROSS - PF", ""),
        ]
        for code, name, category, sequence, calculation_type, amount, percentage, formula, based_on in rules:
            SalaryRule.objects.update_or_create(
                salary_structure=structure,
                code=code,
                defaults={
                    "name": name,
                    "category": category,
                    "sequence": sequence,
                    "calculation_type": calculation_type,
                    "amount": amount,
                    "percentage": percentage,
                    "formula": formula,
                    "based_on": based_on,
                    "is_active": True,
                },
            )
        return structure

    def seed_contracts(self, employees, structure):
        fixed_term_numbers = {"EMP004", "EMP006", "EMP011", "EMP012"}
        current_term_end = self.period_end + timedelta(days=90)
        salaries = {
            "EMP001": "60000", "EMP002": "50000", "EMP003": "45000",
            "EMP004": "52000", "EMP005": "42000", "EMP006": "48000",
            "EMP007": "65000", "EMP008": "30000", "EMP009": "58000",
            "EMP010": "28000", "EMP011": "40000", "EMP012": "56000",
            "EMP013": "90000", "EMP014": "85000", "EMP015": "120000",
        }

        for employee_number, employee in employees.items():
            contract_type = (
                Contract.ContractType.FIXED_TERM
                if employee_number in fixed_term_numbers
                else Contract.ContractType.PERMANENT
            )
            end_date = current_term_end if contract_type == Contract.ContractType.FIXED_TERM else None
            Contract.objects.update_or_create(
                contract_number=f"CTR-{employee_number}",
                defaults={
                    "employee": employee,
                    "salary_structure": structure,
                    "work_schedule": employee.work_schedule,
                    "start_date": employee.hire_date,
                    "end_date": end_date,
                    "contract_type": contract_type,
                    "base_salary": Decimal(salaries[employee_number]),
                    "currency": "INR",
                    "status": Contract.Status.ACTIVE,
                    "notes": "PeoplePay360 demo active contract",
                },
            )

        Contract.objects.update_or_create(
            contract_number="CTR-EMP001-EXPIRED",
            defaults={
                "employee": employees["EMP001"],
                "salary_structure": structure,
                "work_schedule": employees["EMP001"].work_schedule,
                "start_date": date(2024, 1, 1),
                "end_date": date(2024, 12, 31),
                "contract_type": Contract.ContractType.FIXED_TERM,
                "base_salary": Decimal("54000"),
                "currency": "INR",
                "status": Contract.Status.EXPIRED,
                "notes": "PeoplePay360 demo historical contract",
            },
        )
        for employee_number in ("EMP004", "EMP006"):
            active = Contract.objects.get(contract_number=f"CTR-{employee_number}")
            Contract.objects.update_or_create(
                contract_number=f"CTR-{employee_number}-DRAFT",
                defaults={
                    "employee": employees[employee_number],
                    "salary_structure": structure,
                    "work_schedule": employees[employee_number].work_schedule,
                    "start_date": active.end_date + timedelta(days=1),
                    "end_date": active.end_date + timedelta(days=365),
                    "contract_type": Contract.ContractType.FIXED_TERM,
                    "base_salary": active.base_salary + Decimal("5000"),
                    "currency": "INR",
                    "status": Contract.Status.DRAFT,
                    "notes": "PeoplePay360 demo renewal awaiting approval",
                },
            )

    def schedule_day_for(self, schedule, attendance_date):
        day_names = [
            WorkScheduleDay.DayOfWeek.MONDAY,
            WorkScheduleDay.DayOfWeek.TUESDAY,
            WorkScheduleDay.DayOfWeek.WEDNESDAY,
            WorkScheduleDay.DayOfWeek.THURSDAY,
            WorkScheduleDay.DayOfWeek.FRIDAY,
            WorkScheduleDay.DayOfWeek.SATURDAY,
            WorkScheduleDay.DayOfWeek.SUNDAY,
        ]
        return WorkScheduleDay.objects.filter(
            work_schedule=schedule,
            day_of_week=day_names[attendance_date.weekday()],
        ).first()

    def expected_hours_for(self, schedule_day):
        duration = datetime.combine(date.min, schedule_day.end_time) - datetime.combine(
            date.min, schedule_day.start_time
        )
        hours = Decimal(str(duration.total_seconds() / 3600)) - (
            Decimal(schedule_day.break_minutes) / Decimal("60")
        )
        return hours.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    def recent_workdays(self, count):
        days = []
        cursor = self.today
        while len(days) < count:
            if cursor.weekday() < 5:
                days.append(cursor)
            cursor -= timedelta(days=1)
        return list(reversed(days))

    def seed_attendance(self, employees):
        attendance_dates = self.recent_workdays(15)
        special_statuses = {
            (0, 2): AttendanceRecord.Status.LATE,
            (1, 4): AttendanceRecord.Status.ABSENT,
            (2, 6): AttendanceRecord.Status.HALF_DAY,
            (3, 8): AttendanceRecord.Status.ON_LEAVE,
            (4, 10): AttendanceRecord.Status.HOLIDAY,
        }

        for employee_index, employee in enumerate(employees.values()):
            for day_index, attendance_date in enumerate(attendance_dates):
                schedule_day = self.schedule_day_for(
                    employee.work_schedule, attendance_date
                )
                if schedule_day is None:
                    continue
                status = special_statuses.get(
                    (employee_index % 5, day_index % 15),
                    AttendanceRecord.Status.PRESENT,
                )
                expected_hours = self.expected_hours_for(schedule_day)
                check_in = None
                check_out = None
                if status in (
                    AttendanceRecord.Status.PRESENT,
                    AttendanceRecord.Status.LATE,
                    AttendanceRecord.Status.HALF_DAY,
                ):
                    start = datetime.combine(attendance_date, schedule_day.start_time)
                    end = datetime.combine(attendance_date, schedule_day.end_time)
                    if status == AttendanceRecord.Status.LATE:
                        start += timedelta(minutes=30)
                    if status == AttendanceRecord.Status.HALF_DAY:
                        half_day_minutes = max(
                            120,
                            int((expected_hours * Decimal("60")) / Decimal("2")),
                        )
                        end = start + timedelta(minutes=half_day_minutes)
                    check_in = timezone.make_aware(start)
                    check_out = timezone.make_aware(end)

                record, _ = AttendanceRecord.objects.update_or_create(
                    employee=employee,
                    attendance_date=attendance_date,
                    defaults={
                        "work_schedule": employee.work_schedule,
                        "check_in": check_in,
                        "check_out": check_out,
                        "expected_hours": expected_hours,
                        "worked_hours": Decimal("0.00"),
                        "overtime_hours": Decimal("0.00"),
                        "status": status,
                        "notes": "PeoplePay360 rolling demo attendance",
                    },
                )
                if check_in and check_out:
                    update_attendance_hours(record)

    def seed_time_off(self):
        data = [
            ("ANNUAL", "Annual Leave", True, True, False),
            ("SICK", "Sick Leave", True, True, False),
            ("UNPAID", "Unpaid Leave", False, False, True),
            ("CASUAL", "Casual Leave", True, True, False),
        ]
        leave_types = {}
        for code, name, requires_allocation, is_paid, affects_payroll in data:
            leave_type, _ = TimeOffType.objects.update_or_create(
                code=code,
                defaults={
                    "name": name,
                    "description": f"PeoplePay360 {name.lower()} type",
                    "unit": TimeOffType.Unit.DAYS,
                    "requires_allocation": requires_allocation,
                    "requires_approval": True,
                    "affects_payroll": affects_payroll,
                    "is_paid": is_paid,
                    "is_active": True,
                },
            )
            leave_types[code] = leave_type
        return leave_types

    def seed_allocations(self, employees, leave_types, reviewer):
        reviewed_at = timezone.now()
        for employee in employees.values():
            for code, allocated_days in (("ANNUAL", "20"), ("SICK", "12")):
                allocation, created = TimeOffAllocation.objects.get_or_create(
                    employee=employee,
                    time_off_type=leave_types[code],
                    allocation_year=self.year,
                    defaults={
                        "allocated_days": Decimal(allocated_days),
                        "status": TimeOffAllocation.Status.APPROVED,
                        "valid_from": date(self.year, 1, 1),
                        "valid_until": date(self.year, 12, 31),
                        "reviewed_by": reviewer,
                        "reviewed_at": reviewed_at,
                    },
                )
                if not created:
                    allocation.allocated_days = Decimal(allocated_days)
                    allocation.status = TimeOffAllocation.Status.APPROVED
                    allocation.valid_from = date(self.year, 1, 1)
                    allocation.valid_until = date(self.year, 12, 31)
                    allocation.reviewed_by = reviewer
                    allocation.reviewed_at = reviewed_at
                    allocation.save(
                        update_fields=[
                            "allocated_days",
                            "status",
                            "valid_from",
                            "valid_until",
                            "reviewed_by",
                            "reviewed_at",
                        ]
                    )

    def demo_week_start(self):
        year_start = date(self.year, 1, 1)
        year_end = date(self.year, 12, 31)
        week_start = self.today - timedelta(days=self.today.weekday())
        if week_start < year_start:
            week_start += timedelta(days=7)
        if week_start + timedelta(days=4) > year_end:
            week_start -= timedelta(days=7)
        return week_start

    def seed_time_off_requests(self, employees, leave_types, reviewer):
        week_start = self.demo_week_start()
        requests = [
            ("EMP001", "ANNUAL", week_start, week_start + timedelta(days=1), "2", TimeOffRequest.Status.APPROVED, "Demo family visit - approved"),
            ("EMP002", "SICK", week_start + timedelta(days=2), week_start + timedelta(days=2), "1", TimeOffRequest.Status.REJECTED, "Demo medical leave - rejected"),
            ("EMP003", "ANNUAL", week_start + timedelta(days=4), week_start + timedelta(days=4), "1", TimeOffRequest.Status.PENDING, "Demo personal leave - awaiting review"),
        ]
        for employee_number, type_code, start_date, end_date, requested_days, desired_status, reason in requests:
            time_off_request, created = TimeOffRequest.objects.update_or_create(
                employee=employees[employee_number],
                time_off_type=leave_types[type_code],
                start_date=start_date,
                reason=reason,
                defaults={
                    "end_date": end_date,
                    "requested_days": Decimal(requested_days),
                },
            )
            if created:
                if desired_status == TimeOffRequest.Status.APPROVED:
                    approve_time_off_request(time_off_request, reviewer)
                elif desired_status == TimeOffRequest.Status.REJECTED:
                    reject_time_off_request(time_off_request, reviewer)
            elif time_off_request.status == TimeOffRequest.Status.PENDING:
                if desired_status == TimeOffRequest.Status.APPROVED:
                    approve_time_off_request(time_off_request, reviewer)
                elif desired_status == TimeOffRequest.Status.REJECTED:
                    reject_time_off_request(time_off_request, reviewer)
            elif desired_status == TimeOffRequest.Status.PENDING and time_off_request.status != desired_status:
                time_off_request.status = desired_status
                time_off_request.reviewed_by = None
                time_off_request.reviewed_at = None
                time_off_request.save(update_fields=["status", "reviewed_by", "reviewed_at"])

    def seed_payroll(self, employees, structure):
        payrun, _ = Payrun.objects.update_or_create(
            name=f"PeoplePay360 Demo Payroll {self.period_start:%Y-%m}",
            defaults={
                "salary_structure": structure,
                "period_start": self.period_start,
                "period_end": self.period_end,
                "payment_date": None,
                "status": Payrun.Status.DRAFT,
                "employee_count": 0,
                "gross_total": Decimal("0.00"),
                "deduction_total": Decimal("0.00"),
                "net_total": Decimal("0.00"),
            },
        )
        selected = list(employees.values())
        payrun.selected_employees.set(selected)
        gross_total = Decimal("0.00")
        deduction_total = Decimal("0.00")
        net_total = Decimal("0.00")
        for employee in selected:
            contract = get_applicable_contract(
                employee, self.period_start, self.period_end
            )
            results = calculate_salary_rules(structure, contract.base_salary)
            gross_amount = Decimal("0.00")
            deduction_amount = Decimal("0.00")
            payslip, _ = Payslip.objects.update_or_create(
                payrun=payrun,
                employee=employee,
                defaults={
                    "contract": contract,
                    "salary_structure": structure,
                    "period_start": self.period_start,
                    "period_end": self.period_end,
                    "worked_days": Decimal("0.00"),
                    "employee_number_snapshot": employee.employee_number,
                    "employee_name_snapshot": employee.full_name,
                    "currency": contract.currency,
                    "gross_amount": Decimal("0.00"),
                    "deduction_amount": Decimal("0.00"),
                    "net_amount": Decimal("0.00"),
                    "status": Payslip.Status.DRAFT,
                    "generated_at": timezone.now(),
                },
            )
            for _rule_code, result in results.items():
                rule = result["rule"]
                amount = result["amount"]
                if rule.category in (
                    SalaryRule.Category.BASIC,
                    SalaryRule.Category.ALLOWANCE,
                ):
                    gross_amount += amount
                elif rule.category == SalaryRule.Category.DEDUCTION:
                    deduction_amount += amount
                PayslipLine.objects.update_or_create(
                    payslip=payslip,
                    salary_rule=rule,
                    defaults={
                        "code": rule.code,
                        "name": rule.name,
                        "category": rule.category,
                        "sequence": rule.sequence,
                        "base_amount": contract.base_salary,
                        "calculated_amount": amount,
                        "description": f"{rule.name} calculated by the PeoplePay360 salary engine.",
                    },
                )
            net_amount = max(gross_amount - deduction_amount, Decimal("0.00"))
            payslip.gross_amount = gross_amount
            payslip.deduction_amount = deduction_amount
            payslip.net_amount = net_amount
            payslip.worked_days = self.worked_days_for(employee)
            payslip.save(
                update_fields=[
                    "gross_amount",
                    "deduction_amount",
                    "net_amount",
                    "worked_days",
                ]
            )
            gross_total += gross_amount
            deduction_total += deduction_amount
            net_total += net_amount

        payrun.employee_count = len(selected)
        payrun.gross_total = gross_total
        payrun.deduction_total = deduction_total
        payrun.net_total = net_total
        payrun.status = Payrun.Status.COMPUTED
        payrun.save(
            update_fields=[
                "employee_count",
                "gross_total",
                "deduction_total",
                "net_total",
                "status",
            ]
        )

    def worked_days_for(self, employee):
        records = AttendanceRecord.objects.filter(
            employee=employee,
            attendance_date__range=(self.period_start, self.period_end),
        )
        total = Decimal("0.00")
        for record in records:
            if record.status in (
                AttendanceRecord.Status.PRESENT,
                AttendanceRecord.Status.LATE,
            ):
                total += Decimal("1.00")
            elif record.status == AttendanceRecord.Status.HALF_DAY:
                total += Decimal("0.50")
        return total
