"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Printer } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiRequest } from "@/lib/api";
import { mapPayslip, type BackendPayslip } from "@/hooks/usePayroll";
import {
  Page,
  Info,
  Table,
  Status,
  State,
  money,
  date,
  human,
  Brand,
} from "@/components/workspace";
export default function Slip() {
  const { id } = useParams<{ id: string }>();
  const source = useFetch(
    async () => mapPayslip(await apiRequest<BackendPayslip>("/payslips/" + id)),
    [id],
  );
  const s = source.data;
  if (!s) return <State {...source} />;
  return (
    <article className="slip">
      <Brand />
      <Page
        title={s.employee_name}
        sub={
          "Payslip · " +
          s.employee_number +
          " · " +
          date(s.period_start) +
          " – " +
          date(s.period_end)
        }
        actions={
          <>
            <Status status={s.status} />
            <button className="primary" onClick={() => window.print()}>
              <Printer />
              Print or save PDF
            </button>
          </>
        }
      >
        <Info
          values={{
            "Pay run": (
              <Link href={"/dashboard/payroll/payruns/" + s.payrun_id}>
                Pay run #{s.payrun_id}
              </Link>
            ),
            Structure: s.salary_structure_name,
            "Worked days": s.worked_days,
          }}
        />
        <h2>Salary computation</h2>
        <Table
          rows={s.lines}
          pageSize={Math.max(1, s.lines.length)}
          cols={{
            Sequence: (l) => l.sequence,
            Component: (l) => l.rule_name,
            Code: (l) => l.rule_code,
            Category: (l) => human(l.category),
            Amount: (l) => money(l.calculated_amount, s.currency),
          }}
        />
        <Info
          values={{
            Gross: money(s.gross_amount, s.currency),
            Deductions: money(s.deductions_amount, s.currency),
            "Net pay": money(s.net_amount, s.currency),
          }}
        />
      </Page>
    </article>
  );
}
