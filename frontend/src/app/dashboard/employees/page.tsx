"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, Building2, CalendarClock } from "lucide-react";
import { useEmployees, useDepartments } from "@/hooks/useEmployees";
import {
  Page,
  Add,
  Filters,
  Table,
  Person,
  Options,
  Status,
  matches,
} from "@/components/workspace";

export default function Directory() {
  const employees = useEmployees(),
    departments = useDepartments(),
    router = useRouter();
  const [grid, toggle] = useState(true),
    [q, search] = useState(""),
    [dept, filter] = useState(""),
    [status, set] = useState("");
  const rows = (employees.data ?? []).filter(
    (r) =>
      (!dept || r.department_id === dept) &&
      (!status || r.status === status) &&
      matches(
        q,
        r.full_name,
        r.employee_number,
        r.job_title,
        r.department_name,
      ),
  );
  return (
    <Page
      title="Employees"
      sub={
        employees.data && `${rows.length} of ${employees.data.length} people`
      }
      actions={
        <Add onClick={() => router.push("/dashboard/employees/new")}>
          New employee
        </Add>
      }
    >
      <Filters query={q} set={search}>
        <select
          aria-label="Department"
          value={dept}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All departments</option>
          {departments.data?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All statuses</option>
          <Options items={["ACTIVE", "ON_LEAVE", "TERMINATED"]} />
        </select>
        <div className="switch">
          <button
            aria-label="Kanban view"
            aria-pressed={grid}
            onClick={() => toggle(true)}
          >
            <LayoutGrid />
          </button>
          <button
            aria-label="List view"
            aria-pressed={!grid}
            onClick={() => toggle(false)}
          >
            <List />
          </button>
        </div>
      </Filters>
      <Table
        key={q + dept + status}
        source={employees}
        rows={rows}
        open={(r) => router.push("/dashboard/employees/" + r.id)}
        card={
          grid
            ? (r) => (
                <>
                  <Person name={r.full_name!} detail={r.job_title} />
                  <span>
                    <Building2 />
                    {r.department_name}
                  </span>
                  <span>
                    <CalendarClock />
                    {r.work_schedule_name}
                  </span>
                  <span className="line">
                    {r.employee_number}
                    <Status status={r.status} />
                  </span>
                </>
              )
            : undefined
        }
        cols={{
          Employee: (r) => (
            <Person name={r.full_name!} detail={r.employee_number} />
          ),
          Position: (r) => r.job_title,
          Department: (r) => r.department_name,
          Manager: (r) => r.manager_name || "—",
          Status: (r) => <Status status={r.status} />,
        }}
      />
    </Page>
  );
}
