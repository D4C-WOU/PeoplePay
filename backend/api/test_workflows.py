"""Integration contracts for the PeoplePay360 web client.

Run with pytest from backend/. Django creates a separate test database.
The seed smoke test intentionally exercises unmodified demo configuration.
"""

from datetime import date
from decimal import Decimal

from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APITestCase

from attendance.models import AttendanceRecord
from employees.models import Department, Employee
from payroll.models import Payrun, Payslip, SalaryRule, SalaryStructure
from time_off.models import TimeOffAllocation, TimeOffRequest, TimeOffType
from users.models import User


class WorkspaceTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_data", verbosity=0)
        cls.employee = Employee.objects.get(employee_number="EMP001")
        cls.other = Employee.objects.get(employee_number="EMP002")
        cls.hr = User.objects.get(username="neha")
        cls.manager = User.objects.get(username="karan")
        cls.payroll_reader = User.objects.create_user(
            username="reader",
            email="reader@example.test",
            role=User.Role.HR_PAYROLL_USER,
        )
        cls.admin = User.objects.create_user(
            username="administrator", email="admin@example.test", role=User.Role.ADMIN
        )
        cls.structure = SalaryStructure.objects.get(code="MONTHLY-INR")

    def as_user(self, user):
        self.client.force_authenticate(user=user)

    def post(self, path, payload=None, expected=200):
        response = self.client.post(f"/api/{path}/", payload or {}, format="json")
        self.assertEqual(response.status_code, expected, response.data)
        return response.data

    def draft(self, selected=None, expected=201):
        return self.post(
            "payruns",
            {
                "name": "September",
                "period_start": "2026-09-01",
                "period_end": "2026-09-30",
                "payment_date": "2026-10-01",
                "salary_structure": self.structure.pk,
                "selected_employees": [self.employee.pk]
                if selected is None
                else selected,
            },
            expected,
        )


class AccessTests(WorkspaceTests):
    def test_login_refresh_and_profile(self):
        credentials = {"username": "example", "password": "temporary-test-value"}
        account = User.objects.create_user(email="example@example.test", **credentials)
        pair = self.post("auth/login", credentials)
        fresh = self.post("auth/refresh", {"refresh": pair["refresh"]})
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + fresh["access"])
        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["id"], account.pk)
        self.assertEqual(response.data["role"], User.Role.EMPLOYEE)
        self.assertNotIn("password", response.data)

    def test_anonymous_requests_require_login(self):
        for path in ("auth/me", "employees", "payruns", "dashboard", "users"):
            with self.subTest(path=path):
                self.assertEqual(self.client.get(f"/api/{path}/").status_code, 401)

    def test_role_permissions(self):
        paths = ("employees", "payruns", "salary-rules", "users")
        for user, expected in (
            (self.employee.user, (403, 403, 403, 403)),
            (self.hr, (200, 403, 403, 403)),
            (self.payroll_reader, (200, 200, 200, 403)),
            (self.manager, (200, 200, 200, 403)),
            (self.admin, (200, 200, 200, 200)),
        ):
            self.as_user(user)
            for path, status in zip(paths, expected):
                with self.subTest(role=user.role, path=path):
                    self.assertEqual(
                        self.client.get(f"/api/{path}/").status_code, status
                    )

    def test_payroll_reader_cannot_create_run(self):
        self.as_user(self.payroll_reader)
        before = Payrun.objects.count()
        self.draft(expected=403)
        self.assertEqual(Payrun.objects.count(), before)

    def test_only_admin_can_change_user_access(self):
        url = f"/api/users/{self.other.user_id}/"
        payload = {"role": "HR_MANAGER", "is_active": False}
        self.as_user(self.manager)
        self.assertEqual(
            self.client.patch(url, payload, format="json").status_code, 403
        )
        self.other.user.refresh_from_db()
        self.assertTrue(self.other.user.is_active)
        self.assertEqual(self.other.user.role, "EMPLOYEE")
        self.as_user(self.admin)
        response = self.client.patch(url, payload, format="json")
        self.assertEqual(response.status_code, 200)
        self.other.user.refresh_from_db()
        self.assertFalse(self.other.user.is_active)
        self.assertEqual(self.other.user.role, "HR_MANAGER")

    def test_employee_only_sees_own_profile_and_history(self):
        self.as_user(self.employee.user)
        profile = self.client.get("/api/me/employee/").data
        self.assertEqual(profile["id"], self.employee.pk)
        self.assertNotIn("bank_account_number", profile)
        for person in (self.employee, self.other):
            TimeOffRequest.objects.create(
                employee=person,
                time_off_type=TimeOffType.objects.get(code="ANNUAL"),
                start_date=date(2026, 9, 10),
                end_date=date(2026, 9, 10),
                requested_days=1,
            )
        for path, model in (
            ("attendance", AttendanceRecord),
            ("time-off", TimeOffRequest),
        ):
            with self.subTest(path=path):
                rows = self.client.get(f"/api/me/{path}/").data
                expected = model.objects.filter(employee=self.employee)
                self.assertTrue(expected.exists())
                self.assertCountEqual(
                    [row["id"] for row in rows], expected.values_list("pk", flat=True)
                )


class PeopleTests(WorkspaceTests):
    def setUp(self):
        self.as_user(self.hr)

    def test_employee_links_filter_related_records(self):
        for path in ("attendance", "contracts", "time-off/allocations"):
            with self.subTest(path=path):
                rows = self.client.get(
                    f"/api/{path}/", {"employee": self.employee.pk}
                ).data
                self.assertTrue(rows)
                self.assertEqual({row["employee"] for row in rows}, {self.employee.pk})

    def test_attendance_correction_recomputes_break_and_overtime(self):
        record = AttendanceRecord.objects.filter(
            employee=self.employee,
            status=AttendanceRecord.Status.PRESENT,
        ).order_by("attendance_date").first()
        attendance_date = record.attendance_date.isoformat()
        response = self.client.patch(
            f"/api/attendance/{record.pk}/",
            {
                "check_in": f"{attendance_date}T09:00:00+05:30",
                "check_out": f"{attendance_date}T18:30:00+05:30",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        record.refresh_from_db()
        self.assertEqual(record.worked_hours, Decimal("8.50"))
        self.assertEqual(record.overtime_hours, Decimal("1.00"))
        self.assertEqual(record.corrected_by, self.hr)
        self.assertIsNotNone(record.corrected_at)

    def test_duplicate_daily_attendance_is_rejected(self):
        record = AttendanceRecord.objects.filter(
            employee=self.employee,
        ).order_by("attendance_date").first()
        self.post(
            "attendance",
            {
                "employee": self.employee.pk,
                "work_schedule": self.employee.work_schedule_id,
                "attendance_date": record.attendance_date.isoformat(),
                "status": "PRESENT",
            },
            expected=400,
        )
        self.assertEqual(
            AttendanceRecord.objects.filter(
                employee=self.employee, attendance_date=record.attendance_date
            ).count(),
            1,
        )

    def test_schedule_day_edit_updates_weekly_total(self):
        schedule = self.employee.work_schedule
        day = schedule.days.get(day_of_week="MONDAY")
        response = self.client.patch(
            f"/api/work-schedule-days/{day.pk}/", {"break_minutes": 30}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        result = self.client.get(f"/api/work-schedules/{schedule.pk}/")
        self.assertEqual(result.data["weekly_hours"], 38)

    def request_leave(self, end="2026-09-15", expected=201):
        return self.post(
            "time-off/requests/create",
            {
                "employee": self.employee.pk,
                "time_off_type": TimeOffType.objects.get(code="CASUAL").pk,
                "start_date": "2026-09-14",
                "end_date": end,
                "reason": "Family event",
            },
            expected,
        )

    def test_leave_approval_consumes_approved_balance_once(self):
        allocation = self.post(
            "time-off/allocations/create",
            {
                "employee": self.employee.pk,
                "time_off_type": TimeOffType.objects.get(code="CASUAL").pk,
                "allocated_days": "10.00",
                "allocation_year": 2026,
            },
            expected=201,
        )
        self.assertEqual(allocation["status"], "PENDING")
        request = self.request_leave()
        approve = f"time-off/requests/{request['id']}/approve"
        self.post(approve, expected=400)
        self.post(f"time-off/allocations/{allocation['id']}/approve")
        self.as_user(self.employee.user)
        self.post(approve, expected=403)
        self.as_user(self.hr)
        self.assertEqual(self.post(approve)["status"], "APPROVED")
        self.post(approve, expected=400)
        balance = TimeOffAllocation.objects.get(pk=allocation["id"])
        self.assertEqual(balance.used_days, 2)
        self.assertEqual(balance.remaining_days, 8)

    def test_invalid_leave_period_creates_no_request(self):
        before = TimeOffRequest.objects.count()
        self.request_leave(end="2026-09-13", expected=400)
        self.assertEqual(TimeOffRequest.objects.count(), before)

    def test_refusal_is_final(self):
        request_id = self.request_leave()["id"]
        path = f"time-off/requests/{request_id}"
        self.assertEqual(self.post(path + "/reject")["status"], "REJECTED")
        self.post(path + "/approve", expected=400)
        self.assertEqual(TimeOffRequest.objects.get(pk=request_id).status, "REJECTED")


class DemoDataTests(WorkspaceTests):
    def test_seeded_attendance_preserves_local_time_and_deducts_breaks(self):
        late = AttendanceRecord.objects.get(
            employee__employee_number="EMP001",
            status=AttendanceRecord.Status.LATE,
        )
        local = timezone.localtime(late.check_in)
        self.assertEqual((local.hour, local.minute), (10, 30))
        self.assertEqual(late.worked_hours, Decimal("7.00"))

        half_day = AttendanceRecord.objects.get(
            employee__employee_number="EMP003",
            status=AttendanceRecord.Status.HALF_DAY,
        )
        self.assertIsNotNone(half_day.check_in)
        self.assertIsNotNone(half_day.check_out)
        self.assertGreater(half_day.worked_hours, Decimal("0.00"))
        for status in (
            AttendanceRecord.Status.ABSENT,
            AttendanceRecord.Status.ON_LEAVE,
            AttendanceRecord.Status.HOLIDAY,
        ):
            record = AttendanceRecord.objects.filter(status=status).first()
            self.assertIsNotNone(record)
            self.assertIsNone(record.check_in)
            self.assertIsNone(record.check_out)

    def test_unmodified_seed_can_compute_payroll(self):
        self.as_user(self.manager)
        run = self.draft()
        result = self.post(f"payruns/{run['id']}/compute")
        self.assertEqual(result["status"], "COMPUTED")
        self.assertEqual(Decimal(result["net_total"]), Decimal("64800.00"))


class PayrunTests(WorkspaceTests):
    def setUp(self):
        self.as_user(self.manager)

    def test_empty_selection_is_rejected_without_a_draft(self):
        self.draft(selected=[], expected=400)
        self.assertFalse(Payrun.objects.filter(name="September").exists())

    def test_selection_totals_and_paid_history(self):
        run = self.draft()
        path = f"payruns/{run['id']}"
        self.assertEqual(run["status"], "DRAFT")
        self.assertEqual(run["selected_employees"], [self.employee.pk])
        self.assertEqual(run["employee_count"], 1)
        self.assertFalse(Payslip.objects.filter(payrun_id=run["id"]).exists())
        computed = self.post(path + "/compute")
        self.assertEqual(computed["status"], "COMPUTED")
        slip = Payslip.objects.get(payrun_id=run["id"])
        self.assertEqual(slip.employee, self.employee)
        self.assertEqual(slip.gross_amount, 72000)
        self.assertEqual(slip.deduction_amount, 7200)
        self.assertEqual(slip.net_amount, 64800)
        self.assertEqual(Decimal(computed["net_total"]), slip.net_amount)
        self.assertEqual(
            list(slip.lines.order_by("sequence").values_list("code", flat=True)),
            ["BASIC", "HRA", "GROSS", "PF", "NET"],
        )
        self.assertTrue(self.client.get(f"/api/{path}/validation/").data["valid"])
        self.assertEqual(self.post(path + "/validate")["status"], "VALIDATED")
        slip.refresh_from_db()
        self.assertEqual(slip.status, "FINALIZED")
        self.assertEqual(self.post(path + "/paid")["status"], "PAID")
        self.post(path + "/compute", expected=400)
        self.post(path + "/paid", expected=400)
        slip.refresh_from_db()
        self.assertEqual(slip.status, "PAID")
        self.assertEqual(slip.net_amount, 64800)

    def test_invalid_formula_explains_failure_and_keeps_draft(self):
        SalaryRule.objects.filter(salary_structure=self.structure, code="GROSS").update(
            formula="BASIC / 0"
        )
        path = f"payruns/{self.draft()['id']}"
        result = self.post(path + "/compute", expected=400)
        self.assertIn("GROSS", result["detail"])
        self.assertEqual(Payrun.objects.get(pk=path.split("/")[1]).status, "DRAFT")
        self.assertFalse(Payslip.objects.filter(payrun_id=path.split("/")[1]).exists())

    def test_inactive_contract_rolls_back_whole_run(self):
        self.other.contracts.update(status="DRAFT")
        run = self.draft(selected=[self.employee.pk, self.other.pk])
        path = f"payruns/{run['id']}"
        self.post(path + "/compute", expected=400)
        self.assertFalse(Payslip.objects.filter(payrun_id=run["id"]).exists())
        self.assertEqual(Payrun.objects.get(pk=run["id"]).status, "DRAFT")

    def test_terminated_employee_is_ineligible(self):
        self.employee.status = "TERMINATED"
        self.employee.save(update_fields=["status"])
        path = f"payruns/{self.draft()['id']}"
        self.post(path + "/compute", expected=400)
        self.assertFalse(Payslip.objects.filter(payrun_id=path.split("/")[1]).exists())

    def test_draft_cannot_skip_compute(self):
        path = f"payruns/{self.draft()['id']}"
        for action in ("validate", "paid"):
            self.post(f"{path}/{action}", expected=400)
        self.assertEqual(Payrun.objects.get(pk=path.split("/")[1]).status, "DRAFT")
        self.assertFalse(Payslip.objects.filter(payrun_id=path.split("/")[1]).exists())

    def test_missing_bank_details_block_validation(self):
        self.employee.bank_account_number = ""
        self.employee.save(update_fields=["bank_account_number"])
        path = f"payruns/{self.draft()['id']}"
        self.post(path + "/compute")
        report = self.client.get(f"/api/{path}/validation/").data
        self.assertFalse(report["valid"])
        self.assertIn("bank", " ".join(report["warnings"]).lower())
        self.post(path + "/validate", expected=400)
        self.assertEqual(Payrun.objects.get(pk=path.split("/")[1]).status, "COMPUTED")

    def test_duplicate_period_warns_and_blocks_validation(self):
        self.post(f"payruns/{self.draft()['id']}/compute")
        path = f"payruns/{self.draft()['id']}"
        self.post(path + "/compute")
        result = self.post(path + "/validate", expected=400)
        self.assertIn("already has a payslip", " ".join(result["warnings"]))

    def test_reports_only_include_paid_totals_and_respect_filters(self):
        path = f"payruns/{self.draft()['id']}"
        self.post(path + "/compute")
        self.post(path + "/validate")
        url = "/api/dashboard/"
        self.assertEqual(self.client.get(url).data["payroll"]["total_net_paid"], 0)
        self.post(path + "/paid")
        report = self.client.get(url, {"department": self.employee.department_id}).data
        self.assertEqual(report["payroll"]["total_net_paid"], 64800)
        self.assertEqual(report["monthly_salary_trend"][0]["month"], "2026-09")
        for filters in (
            {"period_start": "2026-10-01"},
            {"period_end": "2026-08-31"},
            {"department": Department.objects.get(code="FIN").pk},
            {"employee_type": "INTERN"},
        ):
            with self.subTest(filters=filters):
                excluded = self.client.get(url, filters).data
                self.assertEqual(excluded["payroll"]["total_net_paid"], 0)
                self.assertEqual(excluded["monthly_salary_trend"], [])
