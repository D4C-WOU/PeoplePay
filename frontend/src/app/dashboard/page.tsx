"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Users,
  CalendarDays,
  Clock3,
  Banknote,
  ChevronRight,
  Files,
  CalendarCheck,
  TriangleAlert,
  ChartColumn,
  Wallet,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { useDepartments, useEmployees } from "@/hooks/useEmployees";
import { useMyTimeOff, useTimeOffRequests } from "@/hooks/useTimeOff";
import { useMyAttendance, useAttendance } from "@/hooks/useAttendance";
import { useDashboard } from "@/hooks/usePayroll";
import { apiRequest } from "@/lib/api";
import { time } from "@/lib/hours";
import {
  Page,
  Status,
  Table,
  State,
  Info,
  Options,
  Empty,
  money,
  date,
  human,
  Person,
} from "@/components/workspace";
import type { Employee } from "@/types/employee";
import type { DashboardData } from "@/types/payroll";

function SelfService() {
  const profile = useFetch(() => apiRequest<Employee>("/me/employee")),
    attendance = useMyAttendance(),
    leave = useMyTimeOff();
  const p = profile.data;
  return (
    <Page title="My workspace">
      <State {...profile} />
      {p && (
        <section className="panel">
          <Person name={p.full_name!} detail={p.job_title} />
          <Info
            values={{
              "Employee number": p.employee_number,
              Department: p.department_name,
              Schedule: p.work_schedule_name,
              "Hire date": date(p.hire_date),
              Type: human(p.employee_type),
              Status: <Status status={p.status} />,
            }}
          />
        </section>
      )}
      <h2>My attendance</h2>
      <Table
        source={attendance}
        rows={attendance.data ?? []}
        pageSize={7}
        cols={{
          Date: (r) => date(r.attendance_date),
          "Check-in (IST)": (r) => time(r.check_in) || "—",
          "Check-out (IST)": (r) => time(r.check_out) || "—",
          "Worked hours": (r) => r.worked_hours,
          Overtime: (r) => r.overtime_hours,
          Status: (r) => <Status status={r.status} />,
        }}
      />
      <h2>My time off</h2>
      <Table
        source={leave}
        rows={leave.data ?? []}
        empty="No time off requests yet"
        cols={{
          Type: (r) => r.time_off_type_name,
          Start: (r) => date(r.start_date),
          End: (r) => date(r.end_date),
          Days: (r) => r.requested_days,
          Status: (r) => <Status status={r.status} />,
        }}
      />
    </Page>
  );
}
function HR() {
  const people = useEmployees(),
    attendance = useAttendance(),
    requests = useTimeOffRequests();
  const recent = attendance.data?.[0]?.attendance_date;
  const records = attendance.data?.filter((r) => r.attendance_date === recent);
  const pending = requests.data?.filter((r) => r.status === "PENDING");
  return (
    <Page
      title="People overview"
      sub="Staffing, attendance and time off"
      actions={
        <Link className="primary" href="/dashboard/employees">
          Open directory
          <ChevronRight />
        </Link>
      }
    >
      <div className="metrics">
        <Link href="/dashboard/employees">
          <span>
            <Users />
            Active employees
          </span>
          <strong>
            {people.data?.filter((r) => r.status === "ACTIVE").length ?? "—"}
          </strong>
        </Link>
        <Link href="/dashboard/time-off/requests">
          <span>
            <CalendarDays />
            Pending requests
          </span>
          <strong>{pending?.length ?? "—"}</strong>
        </Link>
        <Link href="/dashboard/attendance">
          <span>
            <Clock3 />
            Missing check-outs
          </span>
          <strong>
            {attendance.data?.filter((r) => r.check_in && !r.check_out)
              .length ?? "—"}
          </strong>
        </Link>
      </div>
      <State {...people} />
      <h2>Pending time off</h2>
      <Table
        source={requests}
        rows={pending ?? []}
        empty="All requests reviewed"
        cols={{
          Employee: (r) => r.employee_name,
          Type: (r) => r.time_off_type_name,
          Start: (r) => date(r.start_date),
          Days: (r) => r.requested_days,
          Review: () => (
            <Link href="/dashboard/time-off/requests">Open requests</Link>
          ),
        }}
      />
      <h2>Latest attendance {recent && "· " + date(recent)}</h2>
      <Table
        source={attendance}
        rows={records ?? []}
        cols={{
          Employee: (r) => r.employee_name,
          "Check-in": (r) => time(r.check_in) || "—",
          "Check-out": (r) => time(r.check_out) || "—",
          Status: (r) => <Status status={r.status} />,
        }}
      />
    </Page>
  );
}
function Trend({
  data,
}: {
  data: NonNullable<DashboardData["monthly_salary_trend"]>;
}) {
  const [offset, set] = useState(0);
  const rows = data.slice(
    Math.max(0, data.length - offset - 6),
    data.length - offset,
  );
  const peak = Math.max(...rows.map((r) => Number(r.net_salary)), 1);
  return (
    <section className="panel">
      <div className="line">
        <h2>Monthly net pay</h2>
        {data.length > 6 && (
          <div className="actions">
            <button
              onClick={() => set(offset + 6)}
              disabled={offset + 6 >= data.length}
            >
              Earlier
            </button>
            <button disabled={!offset} onClick={() => set(offset - 6)}>
              Later
            </button>
          </div>
        )}
      </div>
      {!rows.length ? (
        <Empty>No paid runs in this period</Empty>
      ) : (
        <div className="chart">
          {rows.map((r) => (
            <div key={r.month}>
              <div
                style={{
                  height:
                    Math.max(1, (Number(r.net_salary) * 100) / peak) + "%",
                }}
              >
                <span>{money(r.net_salary ?? 0)}</span>
              </div>
              <small>
                {new Date(r.month + "-01T12:00").toLocaleDateString("en-GB", {
                  month: "short",
                  year: "2-digit",
                })}
              </small>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
function Reports() {
  const [period_start, from] = useState(""),
    [period_end, to] = useState(""),
    [department, filter] = useState(""),
    [employee_type, choose] = useState("");
  const departments = useDepartments();
  const source = useDashboard({
      period_start,
      period_end: period_end < period_start ? "" : period_end,
      department,
      employee_type,
    }),
    d = source.data;
  const teams = (d?.departments ?? []).filter(
    (t) => !department || String(t.id) === department,
  );
  const max = Math.max(1, ...teams.map((t) => Number(t.salary_expenditure)));
  const a = d?.attendance,
    l = d?.time_off,
    w = d?.warnings;
  const alerts = [
    [w?.missing_bank_details, "Missing bank details", "employees"],
    [w?.duplicate_payslips, "Duplicate payslips", "payroll/payslips"],
    [w?.contracts_attention, "Contracts ending within 30 days", "contracts"],
    [a?.missing_checkouts, "Missing check-outs", "attendance"],
  ] as const;
  return (
    <Page
      title="Payroll overview"
      sub="Reports across payroll, attendance and time off"
      actions={
        <Link className="primary" href="/dashboard/payroll/payruns">
          <Wallet />
          Pay runs
          <ChevronRight />
        </Link>
      }
    >
      <div className="filters report-filters">
        <label>
          From
          <input
            type="date"
            value={period_start}
            max={period_end}
            onChange={(e) => from(e.target.value)}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={period_end}
            min={period_start}
            onChange={(e) => to(e.target.value)}
          />
        </label>
        <select
          aria-label="Department"
          value={department}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All departments</option>
          {departments.data?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Employee type"
          value={employee_type}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All employee types</option>
          <Options items={["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]} />
        </select>
        {(period_start || period_end || department || employee_type) && (
          <button
            onClick={() => {
              from("");
              to("");
              filter("");
              choose("");
            }}
          >
            Reset
          </button>
        )}
      </div>
      {period_start && period_end && period_start > period_end ? (
        <p role="alert">Choose an end date on or after the start.</p>
      ) : source.loading || source.error ? (
        <State {...source} />
      ) : (
        d &&
        a &&
        l && (
          <>
            <div className="metrics">
              <div>
                <span>
                  <Banknote />
                  Net salary paid
                </span>
                <strong>{money(d.total_net_paid)}</strong>
              </div>
              <div>
                <span>
                  <Files />
                  Payslips generated
                </span>
                <strong>{d.recent_payslips}</strong>
              </div>
              <div>
                <span>
                  <ChartColumn />
                  Average paid
                </span>
                <strong>{money(d.payroll?.average_salary ?? 0)}</strong>
              </div>
              <div>
                <span>
                  <CalendarCheck />
                  Approved requests
                </span>
                <strong>{l.approved}</strong>
              </div>
              <div>
                <span>
                  <Users />
                  Active employees
                </span>
                <strong>{d.active_employees}</strong>
              </div>
            </div>
            <div className="pair">
              <Trend
                key={[
                  period_start,
                  period_end,
                  department,
                  employee_type,
                ].join()}
                data={d.monthly_salary_trend ?? []}
              />
              <section className="panel">
                <h2>Pay by department</h2>
                <div className="teams">
                  {teams.map((t) => (
                    <div key={t.id}>
                      <div className="line">
                        <span>
                          {t.name} · {t.employee_count} staff
                        </span>
                        <strong>{money(t.salary_expenditure ?? 0)}</strong>
                      </div>
                      <div className="track">
                        <div
                          style={{
                            width:
                              (Number(t.salary_expenditure) * 100) / max + "%",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {!teams.length && <Empty>No departments</Empty>}
                </div>
              </section>
            </div>
            <div className="trio">
              <section className="panel">
                <h2>Attendance</h2>
                <div className="health">
                  <div
                    style={{
                      background: `conic-gradient(var(--green) ${a.health_percentage}%,#e6eeec 0)`,
                    }}
                  >
                    <strong>
                      {a.total ? Math.round(a.health_percentage) + "%" : "—"}
                    </strong>
                  </div>
                  <span>
                    Attendance health
                    <small>
                      {a.total} records · {a.overtime_hours} h overtime
                    </small>
                  </span>
                </div>
                <div className="line">
                  <span>Present {a.present}</span>
                  <span>Late {a.late}</span>
                  <span>Absent {a.absent}</span>
                </div>
              </section>
              <section className="panel">
                <h2>Time off</h2>
                {Object.entries({
                  Approved: l.approved,
                  Pending: l.pending,
                  Rejected: l.rejected,
                  "Balance · all allocations": l.remaining_balance + " days",
                }).map(([k, v]) => (
                  <div key={k} className="line">
                    <span>{k}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </section>
              <section className="panel">
                <h2>Review items</h2>
                {alerts.map(([n, label, path]) => (
                  <Link
                    className="line"
                    key={label}
                    href={"/dashboard/" + path}
                  >
                    <span>
                      {n ? <TriangleAlert color="#b86b17" /> : <CheckCircle2 />}
                      {label}
                    </span>
                    <strong>{n}</strong>
                  </Link>
                ))}
              </section>
            </div>
          </>
        )
      )}
    </Page>
  );
}
export default function Dashboard() {
  const { user } = useAuth();
  return user?.role === "EMPLOYEE" ? (
    <SelfService />
  ) : user?.role === "HR_MANAGER" ? (
    <HR />
  ) : (
    <Reports />
  );
}
