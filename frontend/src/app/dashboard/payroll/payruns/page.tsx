"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useEmployees, useContracts } from "@/hooks/useEmployees";
import { payrunApi, usePayruns, useSalaryStructures } from "@/hooks/usePayroll";
import { useAuth } from "@/hooks/useAuth";
import { canWritePayroll } from "@/lib/auth";
import {
  Page,
  Add,
  Table,
  Options,
  Status,
  Form,
  Field,
  Select,
  Modal,
  Filters,
  State,
  text,
  date,
  matches,
  money,
  SearchBox,
} from "@/components/workspace";

import { eligibleEmployees, type Scope } from "@/lib/eligibility";
function Wizard({ close }: { close: () => void }) {
  const router = useRouter(),
    structures = useSalaryStructures(true),
    people = useEmployees(),
    contracts = useContracts();
  const [scope, save] = useState<Scope>(),
    [step, next] = useState(1),
    [q, search] = useState(""),
    [ids, select] = useState<string[]>([]);
  const loading = [structures, people, contracts].find(
    (s) => s.loading || s.error,
  );
  if (loading) return <State {...loading} />;
  if (step === 1 || !scope)
    return (
      <Form
        label="Continue"
        cancel={close}
        save={async (d) => {
          const start = text(d, "start"),
            end = text(d, "end"),
            pay = text(d, "pay");
          if (end < start)
            throw Error("End date must be on or after the start date.");
          if (pay < end)
            throw Error("Payment date cannot be before the end of the period.");
          save({
            name: text(d, "name"),
            period_start: start,
            period_end: end,
            payment_date: pay,
            salary_structure_id: text(d, "structure"),
          });
          select([]);
          search("");
          next(2);
        }}
      >
        <p>Step 1 of 2 · Define the payroll period</p>
        <Field
          name="name"
          label="Run name"
          required
          defaultValue={scope?.name}
        />
        <Select
          name="structure"
          label="Salary structure"
          required
          defaultValue={scope?.salary_structure_id ?? ""}
        >
          <option value="">Choose structure</option>
          {structures.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <div className="fields">
          <Field
            type="date"
            name="start"
            label="Start date"
            required
            defaultValue={scope?.period_start}
          />
          <Field
            type="date"
            name="end"
            label="End date"
            required
            defaultValue={scope?.period_end}
          />
        </div>
        <Field
          type="date"
          name="pay"
          label="Payment date"
          required
          defaultValue={scope?.payment_date}
        />
      </Form>
    );
  const eligible = eligibleEmployees(
    people.data ?? [],
    contracts.data ?? [],
    scope,
  );
  const visible = eligible.filter((p) =>
    matches(q, p.full_name, p.employee_number, p.department_name),
  );
  const selected =
    visible.length > 0 && visible.every((p) => ids.includes(p.id));
  return (
    <Form
      key="selection"
      label="Create pay run"
      disabled={!ids.length}
      save={async () => {
        if (ids.some((id) => !eligible.some((person) => person.id === id)))
          throw Error(
            "Review your selection. An employee is no longer eligible.",
          );
        const run = await payrunApi.create({ ...scope, employee_ids: ids });
        router.push("/dashboard/payroll/payruns/" + run.id);
      }}
    >
      <p>
        Step 2 of 2 · Select employees with one active contract covering the
        full period.
      </p>
      <div className="line">
        <button type="button" onClick={() => next(1)}>
          Back
        </button>
        <strong>
          {ids.length} of {eligible.length} selected
        </strong>
      </div>
      <SearchBox value={q} set={search} placeholder="Find employee" />
      <Field
        type="checkbox"
        label="Select all matches"
        checked={selected}
        onChange={() =>
          select(
            selected
              ? ids.filter((id) => !visible.some((p) => p.id === id))
              : [...new Set([...ids, ...visible.map((p) => p.id)])],
          )
        }
      />
      <div className="choices">
        {visible.map((p) => (
          <label key={p.id}>
            <input
              type="checkbox"
              checked={ids.includes(p.id)}
              onChange={(e) =>
                select(
                  e.target.checked
                    ? [...ids, p.id]
                    : ids.filter((id) => id !== p.id),
                )
              }
            />
            <span>
              {p.full_name}
              <small>
                {p.department_name} · {p.contract.work_schedule_name}
              </small>
            </span>
            <strong>
              {money(p.contract.base_salary, p.contract.currency)}
            </strong>
          </label>
        ))}
        {!visible.length && (
          <p>
            No eligible employees match. Check the period, structure and
            contracts.
          </p>
        )}
      </div>
    </Form>
  );
}
export default function Payruns() {
  const [status, set] = useState(""),
    [q, search] = useState(""),
    [open, show] = useState(false);
  const source = usePayruns(status),
    router = useRouter(),
    canWrite = canWritePayroll(useAuth().user?.role);
  return (
    <Page
      title="Pay runs"
      actions={canWrite && <Add onClick={() => show(true)}>New pay run</Add>}
    >
      <Filters query={q} set={search}>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All statuses</option>
          <Options
            items={["DRAFT", "COMPUTED", "VALIDATED", "PAID", "CANCELLED"]}
          />
        </select>
      </Filters>
      <Table
        source={source}
        rows={(source.data ?? []).filter((r) =>
          matches(q, r.name, r.salary_structure_name, r.period_start),
        )}
        cols={{
          "Pay run": (r) => r.name,
          Period: (r) => date(r.period_start) + " – " + date(r.period_end),
          Structure: (r) => r.salary_structure_name,
          Employees: (r) => r.employee_count,
          "Net pay": (r) => money(r.total_net, r.payslips?.[0]?.currency),
          Status: (r) => <Status status={r.status} />,
        }}
        open={(r) => router.push("/dashboard/payroll/payruns/" + r.id)}
      />
      {open && (
        <Modal title="New pay run" close={() => show(false)}>
          <Wizard close={() => show(false)} />
        </Modal>
      )}
    </Page>
  );
}
