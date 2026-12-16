import { canAccessHR, canAccessPayroll, type UserRole } from "./auth";

export function accessible(path: string, role: UserRole) {
  const area = path.split("/")[2];
  if (!area || area === "settings") return true;
  if (area === "users") return role === "ADMIN";
  if (["payroll", "salary"].includes(area)) return canAccessPayroll(role);
  return canAccessHR(role);
}

export const modules = [
  {
    name: "Employees",
    links: [
      ["Employee directory", "employees"],
      ["Departments", "departments"],
      ["Work schedules", "work-schedules"],
    ],
  },
  { name: "Contracts", links: [["Contracts", "contracts"]] },
  { name: "Attendance", links: [["Attendance", "attendance"]] },
  {
    name: "Time off",
    links: [
      ["Requests", "time-off/requests"],
      ["Allocations", "time-off/allocations"],
      ["Time off types", "time-off"],
    ],
  },
  {
    name: "Payroll",
    links: [
      ["Pay runs", "payroll/payruns"],
      ["Payslips", "payroll/payslips"],
      ["Salary structures", "salary/structures"],
      ["Salary rules", "salary/rules"],
    ],
  },
  { name: "User access", links: [["User access", "users"]] },
];
