"use client";
import { useRouter } from "next/navigation";
import type { Payslip } from "@/types/payroll";
import { Table, Status, date, money } from "./workspace";
export function Slips({ rows }: { rows: Payslip[] }) {
  const router = useRouter();
  return (
    <Table
      rows={rows}
      open={(s) => router.push("/dashboard/payroll/payslips/" + s.id)}
      cols={{
        Employee: (s) => s.employee_name,
        Period: (s) => date(s.period_start) + " – " + date(s.period_end),
        Structure: (s) => s.salary_structure_name,
        Gross: (s) => money(s.gross_amount, s.currency),
        Deductions: (s) => money(s.deductions_amount, s.currency),
        Net: (s) => money(s.net_amount, s.currency),
        Status: (s) => <Status status={s.status} />,
      }}
    />
  );
}
