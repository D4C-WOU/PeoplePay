"use client";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  useContracts,
  useSchedules,
  useEmployees,
  contractApi,
} from "@/hooks/useEmployees";
import { useSalaryStructures } from "@/hooks/usePayroll";
import { canAccessPayroll } from "@/lib/auth";
import {
  Field,
  Form,
  Select,
  Options,
  State,
  text,
} from "@/components/workspace";
import type { Contract, ContractType, ContractStatus } from "@/types/employee";

export function ContractForm({
  row: r,
  employee,
  done,
  cancel,
}: {
  row?: Contract;
  employee?: string;
  done: () => void;
  cancel: () => void;
}) {
  const payroll = canAccessPayroll(useAuth().user?.role);
  const people = useEmployees(),
    schedules = useSchedules(),
    structures = useSalaryStructures(false, payroll),
    contracts = useContracts();
  const [id, set] = useState(r?.employee_id ?? employee ?? "");
  const person = people.data?.find((p) => p.id === id);
  const pending = [people, schedules, structures, contracts].find(
    (s) => s.error || s.loading,
  );
  if (pending) return <State {...pending} />;
  return (
    <Form
      cancel={cancel}
      label={r ? "Save changes" : "Create contract"}
      save={async (d) => {
        const start = text(d, "start"),
          end = text(d, "end"),
          status = text(d, "status") as ContractStatus;
        if (end && end < start)
          throw Error("End date must be on or after the start date.");
        if (
          status === "ACTIVE" &&
          contracts.data?.some(
            (c) =>
              c.id !== r?.id &&
              c.employee_id === id &&
              c.status === "ACTIVE" &&
              (!c.end_date || c.end_date >= start) &&
              (!end || c.start_date <= end),
          )
        )
          throw Error(
            "This employee already has an active contract covering these dates.",
          );
        const payload = {
          employee_id: id,
          contract_number: text(d, "number"),
          contract_type: text(d, "type") as ContractType,
          start_date: start,
          end_date: end || null,
          status,
          base_salary: Number(text(d, "salary")),
          currency: text(d, "currency").toUpperCase(),
          salary_structure_id: text(d, "structure"),
          work_schedule_id: text(d, "schedule"),
          notes: text(d, "notes"),
        };
        if (r) await contractApi.update(r.id, payload);
        else await contractApi.create(payload);
        done();
      }}
    >
      <div className="fields">
        <Field
          label="Contract number"
          name="number"
          required
          defaultValue={r?.contract_number}
        />
        <Select
          label="Employee"
          required
          value={id}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Choose employee</option>
          {people.data?.map((e) => (
            <option value={e.id} key={e.id}>
              {e.full_name} · {e.department_name}
            </option>
          ))}
        </Select>
        <Select
          label="Contract type"
          name="type"
          defaultValue={r?.contract_type}
        >
          <Options
            items={["PERMANENT", "FIXED_TERM", "PART_TIME", "CONTRACT"]}
          />
        </Select>
        <Select label="Status" name="status" defaultValue={r?.status}>
          <Options items={["DRAFT", "ACTIVE", "EXPIRED", "TERMINATED"]} />
        </Select>
        <Field
          type="date"
          label="Start date"
          name="start"
          required
          defaultValue={r?.start_date}
        />
        <Field
          type="date"
          label="End date"
          name="end"
          defaultValue={r?.end_date ?? ""}
        />
        <Field
          type="number"
          label="Base salary"
          name="salary"
          min="0"
          step=".01"
          required
          defaultValue={r?.base_salary}
        />
        <Field
          label="Currency"
          name="currency"
          required
          pattern="[A-Za-z]{3}"
          defaultValue={r?.currency ?? "INR"}
        />
        <Select
          key={id}
          label="Work schedule"
          name="schedule"
          required
          defaultValue={
            (id === r?.employee_id
              ? r?.work_schedule_id
              : person?.work_schedule_id) ?? ""
          }
        >
          <option value="">Choose schedule</option>
          {schedules.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        {payroll ? (
          <Select
            label="Salary structure"
            name="structure"
            required
            defaultValue={r?.salary_structure_id ?? ""}
          >
            <option value="">Choose structure</option>
            {structures.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        ) : (
          <Field
            label={
              "Salary structure ID" +
              (r ? " · " + r.salary_structure_name : " from payroll")
            }
            type="number"
            min="1"
            name="structure"
            required
            defaultValue={r?.salary_structure_id}
          />
        )}
      </div>
      <label>
        Notes
        <textarea name="notes" defaultValue={r?.notes ?? ""} />
      </label>
    </Form>
  );
}
