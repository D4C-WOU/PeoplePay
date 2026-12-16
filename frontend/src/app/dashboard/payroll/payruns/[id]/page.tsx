"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { payrunApi, usePayrun } from "@/hooks/usePayroll";
import { useEmployees } from "@/hooks/useEmployees";
import { useFetch } from "@/hooks/useFetch";
import { useAuth } from "@/hooks/useAuth";
import { canWritePayroll } from "@/lib/auth";
import { apiRequest, ApiError } from "@/lib/api";
import { Slips } from "@/components/slips";
import {
  Page,
  Status,
  Alert,
  State,
  Field,
  Form,
  date,
  money,
  Info,
} from "@/components/workspace";

export default function Run() {
  const { id } = useParams<{ id: string }>(),
    source = usePayrun(id),
    run = source.data,
    people = useEmployees(),
    canWrite = canWritePayroll(useAuth().user?.role);
  const check = useFetch(
    () =>
      canWrite && run && run.status !== "PAID"
        ? payrunApi.check(id)
        : Promise.resolve(null),
    [id, canWrite, run?.status],
  );
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  if (!run || source.loading || source.error) return <State {...source} />;
  const status = run.status,
    currency = run.payslips?.[0]?.currency;
  const action =
    status === "DRAFT"
      ? "compute"
      : status === "COMPUTED"
        ? "validate"
        : status === "VALIDATED"
          ? "paid"
          : null;
  async function advance() {
    if (!action || busy) return;
    if (
      action === "paid" &&
      !window.confirm(
        "Mark this run and all its payslips as paid? This records the status only.",
      )
    )
      return;
    wait(true);
    set("");
    try {
      await payrunApi[action](id);
      source.reload();
    } catch (e) {
      set(
        e instanceof ApiError && e.status >= 500 && action === "compute"
          ? "Payroll calculation failed. Review the salary formulas, rule order and employee contracts before retrying."
          : e instanceof Error
            ? e.message
            : "Could not update run.",
      );
      check.reload();
    } finally {
      wait(false);
    }
  }
  return (
    <Page
      title={run.name}
      sub={date(run.period_start) + " – " + date(run.period_end)}
      actions={
        <>
          <Status status={status} />
          {canWrite && action && (
            <button
              className="primary"
              disabled={
                busy ||
                check.loading ||
                !check.data ||
                (action === "validate" && !check.data.valid) ||
                (action === "paid" && !run.payment_date)
              }
              onClick={advance}
            >
              {busy
                ? "Processing…"
                : {
                    compute: "Compute",
                    validate: "Validate",
                    paid: "Mark paid",
                  }[action]}
            </button>
          )}
        </>
      }
    >
      <div className="panel">
        <Info
          values={{
            Structure: run.salary_structure_name,
            "Payment date": date(run.payment_date),
            Employees: run.employee_count,
            Gross: money(run.total_gross, currency),
            Deductions: money(run.total_deductions, currency),
            "Net pay": money(run.total_net, currency),
          }}
        />
        {canWrite && action && !run.payment_date && (
          <Form
            label="Save payment date"
            save={async (d) => {
              await apiRequest("/payruns/" + id, {
                method: "PATCH",
                body: { payment_date: d.get("date") },
              });
              source.reload();
            }}
          >
            <Field
              label="Payment date"
              type="date"
              name="date"
              min={run.period_end}
              required
            />
          </Form>
        )}
        <Alert error={error} />
        {canWrite && action && (
          <>
            <State {...check} />
            {check.data?.warnings.map((w, i) => (
              <Alert key={i} error={typeof w === "string" ? w : w.message} />
            ))}
            {check.data?.valid && <p>No payroll warnings.</p>}
          </>
        )}
      </div>
      {status === "DRAFT" ? (
        <section className="panel">
          <h2>Selected employees</h2>
          {run.employee_ids.map((i) => (
            <Link key={i} href={"/dashboard/employees/" + i}>
              {people.data?.find((e) => e.id === i)?.full_name ??
                "Employee " + i}
            </Link>
          ))}
        </section>
      ) : (
        <>
          <h2>Payslips</h2>
          <Slips rows={run.payslips ?? []} />
        </>
      )}
    </Page>
  );
}
