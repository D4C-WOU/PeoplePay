"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { usePayslips, usePayruns } from "@/hooks/usePayroll";
import { Page, Options, Filters, matches, State } from "@/components/workspace";
import { Slips } from "@/components/slips";
export default function Payslips() {
  const params = useSearchParams();
  const [q, search] = useState(""),
    [status, set] = useState(""),
    [run, choose] = useState(params.get("payrun_id") ?? "");
  const source = usePayslips({ payrun_id: run, status }),
    runs = usePayruns();
  return (
    <Page title="Payslips">
      <Filters query={q} set={search}>
        <select
          aria-label="Pay run"
          value={run}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All pay runs</option>
          {runs.data?.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All statuses</option>
          <Options items={["DRAFT", "FINALIZED", "PAID", "CANCELLED"]} />
        </select>
      </Filters>
      {source.loading || source.error ? (
        <State {...source} />
      ) : (
        <Slips
          rows={(source.data ?? []).filter((s) =>
            matches(q, s.employee_name, s.employee_number, s.period_start),
          )}
        />
      )}
    </Page>
  );
}
