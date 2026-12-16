"use client";
import { useState } from "react";
import {
  useTimeOffRequests,
  useAllocations,
  useTimeOffTypes,
  timeOffApi,
} from "@/hooks/useTimeOff";
import { apiRequest } from "@/lib/api";
import {
  Page,
  Table,
  Add,
  Options,
  Status,
  Form,
  Field,
  Select,
  State,
  Modal,
  text,
  date,
  Info,
  Alert,
} from "@/components/workspace";
import { useEmployeeFilter } from "@/components/employees/filter";
import type { TimeOffRequest, TimeOffAllocation } from "@/types/time-off";

type Leave = TimeOffRequest | TimeOffAllocation;
function Review({ row: r, done }: { row: Leave; done: () => void }) {
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  async function action(kind: "approve" | "reject") {
    wait(true);
    set("");
    try {
      if ("start_date" in r) await timeOffApi[kind](r.id);
      else
        await apiRequest(`/time-off/allocations/${r.id}/${kind}`, {
          method: "POST",
        });
      done();
    } catch (e) {
      set(e instanceof Error ? e.message : "Could not update status.");
      wait(false);
    }
  }
  return (
    <>
      <Info
        values={{
          Employee: r.employee_name,
          Type: r.time_off_type_name,
          Status: <Status status={r.status!} />,
          ...("start_date" in r
            ? {
                Start: date(r.start_date),
                End: date(r.end_date),
                Days: r.requested_days,
                Reason: r.reason,
              }
            : {
                "Valid from": date(r.valid_from),
                "Valid until": date(r.valid_to),
                Allocated: r.allocated_days,
                Taken: r.used_days,
                Remaining: r.remaining_days,
              }),
        }}
      />
      <Alert error={error} />
      {r.status === "PENDING" && (
        <footer className="actions">
          <button disabled={busy} onClick={() => action("reject")}>
            Refuse
          </button>
          <button
            disabled={busy}
            className="primary"
            onClick={() => action("approve")}
          >
            Approve
          </button>
        </footer>
      )}
    </>
  );
}
function LeaveList<T extends Leave>({
  source,
  cols,
  allocation = false,
  filter,
}: {
  source: {
    data: T[] | null;
    loading: boolean;
    error: string | null;
    reload: () => void;
  };
  cols: Record<string, (r: T) => React.ReactNode>;
  allocation?: boolean;
  filter: ReturnType<typeof useEmployeeFilter>;
}) {
  const [row, edit] = useState<T | null>(),
    [status, set] = useState("");
  const { selector, id, employees } = filter,
    types = useTimeOffTypes(true);
  const name = allocation ? "allocation" : "request";
  const close = () => edit(undefined),
    done = () => {
      close();
      source.reload();
    };
  const pending = [employees, types].find((s) => s.loading || s.error);
  return (
    <Page
      title={allocation ? "Leave allocations" : "Time off requests"}
      actions={<Add onClick={() => edit(null)}>New {name}</Add>}
    >
      <div className="filters">
        {selector}
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All statuses</option>
          <Options
            items={[
              "PENDING",
              "APPROVED",
              "REJECTED",
              ...(allocation ? [] : ["CANCELLED"]),
            ]}
          />
        </select>
      </div>
      <Table
        key={status + id}
        source={source}
        rows={(source.data ?? []).filter((r) => !status || r.status === status)}
        cols={{
          Employee: (r) => r.employee_name,
          Type: (r) => r.time_off_type_name,
          ...cols,
          Status: (r) => <Status status={r.status!} />,
        }}
        open={edit}
      />
      {row !== undefined && (
        <Modal title={(row ? "Review " : "New ") + name} close={close}>
          {row ? (
            <Review row={row} done={done} />
          ) : pending ? (
            <State {...pending} />
          ) : (
            <Form
              cancel={close}
              label={"Create " + name}
              save={async (d) => {
                const base = {
                  employee_id: text(d, "employee"),
                  time_off_type_id: text(d, "type"),
                };
                if (allocation) {
                  const year = Number(text(d, "year"));
                  if (
                    source.data?.some(
                      (r) =>
                        r.employee_id === base.employee_id &&
                        r.time_off_type_id === base.time_off_type_id &&
                        "year" in r &&
                        r.year === year,
                    )
                  )
                    throw Error(
                      "An allocation already exists for this employee, type and year.",
                    );
                  await timeOffApi.createAllocation({
                    ...base,
                    year,
                    allocated_days: Number(text(d, "days")),
                  });
                } else {
                  const start_date = text(d, "start"),
                    end_date = text(d, "end");
                  if (start_date > end_date)
                    throw Error("End date must be on or after the start date.");
                  await timeOffApi.createRequest({
                    ...base,
                    start_date,
                    end_date,
                    reason: text(d, "reason"),
                  });
                }
                done();
              }}
            >
              <div className="fields">
                <Select
                  label="Employee"
                  name="employee"
                  required
                  defaultValue={id}
                >
                  <option value="">Choose employee</option>
                  {employees.data?.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.full_name}
                    </option>
                  ))}
                </Select>
                <Select label="Time off type" name="type" required>
                  <option value="">Choose type</option>
                  {types.data
                    ?.filter((t) => !allocation || t.requires_allocation)
                    .map((t) => (
                      <option
                        key={t.id}
                        value={t.id}
                        disabled={t.unit === "HOURS"}
                      >
                        {t.name}
                        {t.unit === "HOURS" ? " (hourly unavailable)" : ""}
                      </option>
                    ))}
                </Select>
                {allocation ? (
                  <>
                    <Field
                      type="number"
                      name="year"
                      label="Calendar year"
                      required
                      min="1900"
                      max="9999"
                      defaultValue={new Date().getFullYear()}
                    />
                    <Field
                      type="number"
                      name="days"
                      label="Allocated days"
                      step=".01"
                      min=".01"
                      required
                    />
                  </>
                ) : (
                  <>
                    <Field
                      type="date"
                      name="start"
                      label="Start date"
                      required
                    />
                    <Field type="date" name="end" label="End date" required />
                  </>
                )}
              </div>
              {!allocation && (
                <label>
                  Reason
                  <textarea name="reason" />
                </label>
              )}
            </Form>
          )}
        </Modal>
      )}
    </Page>
  );
}

export function Requests() {
  const filter = useEmployeeFilter(),
    source = useTimeOffRequests({ employee_id: filter.id });
  return (
    <LeaveList
      source={source}
      filter={filter}
      cols={{
        Start: (r) => date(r.start_date),
        End: (r) => date(r.end_date),
        Days: (r) => r.requested_days,
      }}
    />
  );
}
export function Allocations() {
  const filter = useEmployeeFilter(),
    source = useAllocations({ employee_id: filter.id });
  return (
    <LeaveList
      allocation
      source={source}
      filter={filter}
      cols={{
        Year: (r) => r.year,
        Allocated: (r) => r.allocated_days,
        Taken: (r) => r.used_days,
        Remaining: (r) => r.remaining_days,
      }}
    />
  );
}
