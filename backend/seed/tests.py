from calendar import monthrange

from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from attendance.models import AttendanceRecord
from contracts.models import Contract
from employees.models import Department, Employee
from payroll.models import Payrun, Payslip, PayslipLine
from time_off.models import TimeOffAllocation, TimeOffRequest
from users.models import User


class SeedDataCommandTests(TestCase):
    def demo_counts(self):
        return {
            "users": User.objects.filter(email__endswith="@peoplepay360.com").count(),
            "departments": Department.objects.filter(
                code__in=["ENG", "HR", "FIN", "SALES", "OPS"]
            ).count(),
            "employees": Employee.objects.filter(
                employee_number__startswith="EMP"
            ).count(),
            "contracts": Contract.objects.filter(
                contract_number__startswith="CTR-EMP"
            ).count(),
            "attendance": AttendanceRecord.objects.filter(
                employee__employee_number__startswith="EMP"
            ).count(),
            "allocations": TimeOffAllocation.objects.filter(
                employee__employee_number__startswith="EMP"
            ).count(),
            "requests": TimeOffRequest.objects.filter(
                employee__employee_number__startswith="EMP"
            ).count(),
            "payruns": Payrun.objects.filter(
                name__startswith="PeoplePay360 Demo Payroll"
            ).count(),
            "payslips": Payslip.objects.filter(
                payrun__name__startswith="PeoplePay360 Demo Payroll"
            ).count(),
            "lines": PayslipLine.objects.filter(
                payslip__payrun__name__startswith="PeoplePay360 Demo Payroll"
            ).count(),
        }

    def test_seed_is_repeatable_and_preserves_demo_counts(self):
        call_command("seed_data", verbosity=0)
        first_counts = self.demo_counts()

        call_command("seed_data", verbosity=0)
        second_counts = self.demo_counts()

        self.assertEqual(first_counts, second_counts)
        self.assertEqual(first_counts["users"], 15)
        self.assertEqual(first_counts["employees"], 15)
        self.assertEqual(first_counts["payruns"], 1)
        self.assertEqual(first_counts["payslips"], 15)
        self.assertEqual(first_counts["lines"], 75)

    def test_seeded_relationships_and_workflows_are_valid(self):
        call_command("seed_data", verbosity=0)
        today = timezone.localdate()
        period_start = today.replace(day=1)
        period_end = today.replace(
            day=monthrange(today.year, today.month)[1]
        )

        for role in User.Role.values:
            self.assertTrue(User.objects.filter(role=role).exists(), role)

        employees = Employee.objects.filter(employee_number__startswith="EMP")
        self.assertEqual(employees.count(), 15)
        self.assertTrue(
            all(
                employee.manager_id is None
                or Employee.objects.filter(pk=employee.manager_id).exists()
                for employee in employees
            )
        )
        self.assertFalse(
            AttendanceRecord.objects.filter(
                employee__in=employees,
                check_in__isnull=False,
                check_out__isnull=True,
            ).exists()
        )
        self.assertFalse(
            AttendanceRecord.objects.filter(
                employee__in=employees,
                check_in__isnull=True,
                check_out__isnull=False,
            ).exists()
        )

        payrun = Payrun.objects.get(name__startswith="PeoplePay360 Demo Payroll")
        self.assertEqual(payrun.status, Payrun.Status.COMPUTED)
        self.assertEqual(payrun.period_start, period_start)
        self.assertEqual(payrun.period_end, period_end)
        self.assertEqual(payrun.payslips.count(), employees.count())

        approved = TimeOffRequest.objects.get(
            reason="Demo family visit - approved"
        )
        self.assertEqual(approved.status, TimeOffRequest.Status.APPROVED)
        self.assertIsNotNone(approved.reviewed_by_id)
        self.assertIsNotNone(approved.reviewed_at)
