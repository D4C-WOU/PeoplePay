"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ContractForm } from "@/components/contracts/contract-dialog";
import { useEmployeeFilter } from "@/components/employees/filter";
import { useContracts } from "@/hooks/useEmployees";
import {
  Page,
  Filters,
  Add,
  Table,
  Status,
  Options,
  Modal,
  date,
  money,
  matches,
} from "@/components/workspace";
export default function Contracts() {
  const [q, search] = useState(""),
    [status, set] = useState(""),
    [create, show] = useState(false);
  const { id, selector } = useEmployeeFilter(),
    router = useRouter(),
    source = useContracts({ employee_id: id, status });
  return (
    <Page
      title="Contracts"
      actions={<Add onClick={() => show(true)}>New contract</Add>}
    >
      <Filters query={q} set={search}>
        {selector}
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All statuses</option>
          <Options items={["DRAFT", "ACTIVE", "EXPIRED", "TERMINATED"]} />
        </select>
      </Filters>
      <Table
        source={source}
        rows={(source.data ?? []).filter((r) =>
          matches(
            q,
            r.employee_name,
            r.contract_number,
            r.salary_structure_name,
          ),
        )}
        open={(r) => router.push("/dashboard/contracts/" + r.id)}
        cols={{
          Contract: (r) => r.contract_number,
          Employee: (r) => r.employee_name,
          Start: (r) => date(r.start_date),
          End: (r) => date(r.end_date),
          Schedule: (r) => r.work_schedule_name,
          "Base salary": (r) => money(r.base_salary, r.currency),
          Status: (r) => <Status status={r.status} />,
        }}
      />
      {create && (
        <Modal title="New contract" close={() => show(false)}>
          <ContractForm
            employee={id}
            cancel={() => show(false)}
            done={() => {
              show(false);
              source.reload();
            }}
          />
        </Modal>
      )}
    </Page>
  );
}
