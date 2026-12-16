"use client";
import { useState } from "react";
import { useSchedules } from "@/hooks/useEmployees";
import { useAttendance, attendanceApi } from "@/hooks/useAttendance";
import { useEmployeeFilter } from "@/components/employees/filter";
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
  text,
  date,
  Info,
  State,
} from "@/components/workspace";
import { duration, time, today, weekdays } from "@/lib/hours";
import type { AttendanceRecord, AttendanceStatus } from "@/types/attendance";
import type { Employee } from "@/types/employee";

const statuses = [
  "PRESENT",
  "ABSENT",
  "LATE",
  "HALF_DAY",
  "ON_LEAVE",
  "HOLIDAY",
];
function Entry({
  r,
  people,
  id,
  done,
  close,
}: {
  r: AttendanceRecord | null;
  people: Employee[];
  id: string;
  done: () => void;
  close: () => void;
}) {
  const schedules = useSchedules();
  const [employee, choose] = useState(r?.employee_id || id);
  const [day, setDay] = useState(r?.attendance_date || today());
  const [schedule, set] = useState(
    r?.work_schedule_id ||
      people.find((e) => e.id === id)?.work_schedule_id ||
      "",
  );
  const [start, checkIn] = useState(time(r?.check_in)),
    [end, checkOut] = useState(time(r?.check_out));
  const pattern = schedules.data
    ?.find((s) => s.id === schedule)
    ?.days.find(
      (d) =>
        d.day_of_week === weekdays[(new Date(day + "T12:00").getDay() + 6) % 7],
    );
  const expected = pattern
    ? duration(pattern.start_time!, pattern.end_time!, pattern.break_minutes)
    : 0;
  const worked =
    start && end
      ? Math.max(0, duration(start, end, pattern?.break_minutes ?? 0))
      : 0;
  const overtime = Math.max(0, Number((worked - expected).toFixed(2)));
  if (schedules.error || schedules.loading) return <State {...schedules} />;
  return (
    <Form
      label={r ? "Save correction" : "Record attendance"}
      cancel={close}
      save={async (d) => {
        const stamp = (s: string) => (s ? day + "T" + s + ":00+05:30" : null);
        if (end && (!start || end <= start))
          throw Error("Check-out must follow check-in on the same day.");
        if (r && (!start || !end))
          throw Error("Corrections require both check-in and check-out.");
        if (
          ["PRESENT", "LATE", "HALF_DAY"].includes(text(d, "status")) &&
          !start
        )
          throw Error("Add a check-in for this attendance status.");
        if (expected < 0)
          throw Error("Correct the schedule hours before saving.");
        const payload = {
          employee_id: employee,
          work_schedule_id: schedule,
          attendance_date: day,
          check_in: stamp(start),
          check_out: stamp(end),
          expected_hours: expected,
          worked_hours: worked,
          overtime_hours: overtime,
          status: text(d, "status") as AttendanceStatus,
          notes: text(d, "notes"),
        };
        if (r) await attendanceApi.update(r.id, payload);
        else await attendanceApi.create(payload);
        done();
      }}
    >
      <div className="fields">
        <Select
          label="Employee"
          required
          value={employee}
          disabled={!!r}
          onChange={(e) => {
            choose(e.target.value);
            set(
              people.find((p) => p.id === e.target.value)?.work_schedule_id ??
                "",
            );
          }}
        >
          <option value="">Choose employee</option>
          {people.map((e) => (
            <option key={e.id} value={e.id}>
              {e.full_name}
            </option>
          ))}
        </Select>
        <Field
          type="date"
          label="Date"
          required
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
        <Select
          label="Work schedule"
          required
          value={schedule}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Choose schedule</option>
          {schedules.data?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select label="Status" name="status" defaultValue={r?.status}>
          <Options items={statuses} />
        </Select>
        <Field
          label="Check-in (IST)"
          type="time"
          value={start}
          onChange={(e) => checkIn(e.target.value)}
        />
        <Field
          label="Check-out (IST)"
          type="time"
          value={end}
          onChange={(e) => checkOut(e.target.value)}
        />
      </div>
      <Info
        values={{
          "Expected hours": expected,
          "Worked hours": worked,
          Overtime: overtime,
        }}
      />
      <label>
        Notes
        <textarea name="notes" defaultValue={r?.notes ?? ""} />
      </label>
      {r?.corrected_at && (
        <small>
          Corrected by {r.corrected_by_name} on {date(r.corrected_at)}
        </small>
      )}
    </Form>
  );
}
export default function Attendance() {
  const { selector, id, employees } = useEmployeeFilter();
  const [status, set] = useState(""),
    [day, filter] = useState(""),
    [row, edit] = useState<AttendanceRecord | null>();
  const source = useAttendance({ employee_id: id, status });
  const close = () => edit(undefined);
  return (
    <Page
      title="Attendance"
      sub="Review daily hours and correct missed punches. All times are in IST."
      actions={<Add onClick={() => edit(null)}>New entry</Add>}
    >
      <div className="filters">
        {selector}
        <input
          type="date"
          aria-label="Attendance date"
          value={day}
          onChange={(e) => filter(e.target.value)}
        />
        <button onClick={() => filter(day ? "" : today())}>
          {day ? "All dates" : "Today"}
        </button>
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All statuses</option>
          <Options items={statuses} />
        </select>
      </div>
      <Table
        key={id + day + status}
        source={source}
        open={edit}
        rows={(source.data ?? []).filter(
          (r) => !day || r.attendance_date === day,
        )}
        cols={{
          Employee: (r) => r.employee_name,
          Date: (r) => date(r.attendance_date),
          "Check-in": (r) => time(r.check_in) || "—",
          "Check-out": (r) =>
            time(r.check_out) || (r.check_in ? "Missing" : "—"),
          "Worked hours": (r) => r.worked_hours,
          Overtime: (r) => r.overtime_hours,
          Status: (r) => <Status status={r.status} />,
          "Corrected by": (r) => r.corrected_by_name || "—",
        }}
      />
      {row !== undefined && (
        <Modal
          title={row ? "Attendance correction" : "New attendance"}
          close={close}
        >
          {employees.data ? (
            <Entry
              r={row}
              people={employees.data}
              id={id}
              close={close}
              done={() => {
                close();
                source.reload();
              }}
            />
          ) : (
            <State {...employees} />
          )}
        </Modal>
      )}
    </Page>
  );
}
