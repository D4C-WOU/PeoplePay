import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessHR,
  canAccessPayroll,
  canWritePayroll,
} from "../src/lib/auth.ts";
import { duration, time } from "../src/lib/hours.ts";
import { eligibleEmployees } from "../src/lib/eligibility.ts";

const period = {
  period_start: "2026-09-01",
  period_end: "2026-09-30",
  salary_structure_id: "5",
};
const staff = { id: "7", status: "ACTIVE" };
const contract = {
  employee_id: "7",
  start_date: "2026-09-01",
  end_date: "2026-09-30",
  status: "ACTIVE",
  salary_structure_id: "5",
};

test("The wizard includes matching dates and open-ended contracts", () => {
  for (const end_date of ["2026-09-30", null]) {
    const [person] = eligibleEmployees(
      [staff, { id: "8", status: "ACTIVE" }],
      [{ ...contract, end_date }],
      period,
    );
    assert.equal(person.id, staff.id);
    assert.equal(person.contract.end_date, end_date);
  }
});
test("No partial, ambiguous, wrong-structure or inactive contracts", () => {
  for (const changes of [
    { start_date: "2026-09-02" },
    { end_date: "2026-09-29" },
    { status: "DRAFT" },
    { salary_structure_id: "2" },
  ]) {
    assert.deepEqual(
      eligibleEmployees([staff], [{ ...contract, ...changes }], period),
      [],
    );
  }
  assert.deepEqual(
    eligibleEmployees(
      [staff],
      [contract, { ...contract, status: "DRAFT" }],
      period,
    ),
    [],
  );
  assert.deepEqual(
    eligibleEmployees([{ ...staff, status: "TERMINATED" }], [contract], period),
    [],
  );
});
test("Role controls match Django payroll permissions", () => {
  for (const [role, hr, payroll, write] of [
    ["EMPLOYEE", false, false, false],
    ["HR_MANAGER", true, false, false],
    ["HR_PAYROLL_USER", true, true, false],
    ["HR_PAYROLL_MANAGER", true, true, true],
    ["ADMIN", true, true, true],
  ]) {
    assert.deepEqual(
      [canAccessHR(role), canAccessPayroll(role), canWritePayroll(role)],
      [hr, payroll, write],
    );
  }
});
test("Hours exclude breaks and use the Django time zone", () => {
  assert.equal(duration("09:00:00", "17:30:00", 60), 7.5);
  assert.equal(duration("09:20", "17:30", 60), 7.17);
  assert.equal(time("2026-09-01T03:30:00Z"), "09:00");
});
