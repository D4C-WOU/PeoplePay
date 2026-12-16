"use client";
import { useState } from "react";
import { useSchedules } from "@/hooks/useEmployees";
import { apiRequest } from "@/lib/api";
import { weekdays, duration } from "@/lib/hours";
import type { WorkSchedule } from "@/types/employee";
import {
  Page,
  Add,
  Table,
  Active,
  Filters,
  Form,
  Field,
  Modal,
  matches,
  text,
  human,
} from "@/components/workspace";

function Pattern({
  row,
  done,
  close,
}: {
  row: WorkSchedule | null;
  done: () => void;
  close: () => void;
}) {
  const [days, set] = useState(
    [...(row?.days ?? [])].sort(
      (a, b) =>
        weekdays.indexOf(a.day_of_week) - weekdays.indexOf(b.day_of_week),
    ),
  );
  const hours = days.map((d) =>
    duration(d.start_time ?? "", d.end_time ?? "", d.break_minutes),
  );
  return (
    <Form
      cancel={close}
      save={async (d) => {
        if (!days.length && d.has("active"))
          throw Error(
            "Save this schedule as inactive until working days are assigned.",
          );
        if (hours.some((n) => n <= 0))
          throw Error(
            "End time must follow start time and allow for the break.",
          );
        const changed = days.filter(
          (day) =>
            JSON.stringify(day) !==
            JSON.stringify(row?.days.find((a) => a.id === day.id)),
        );
        // Each existing day is independently writable. Save only edits, then refresh the schedule.
        for (const day of changed)
          await apiRequest("/work-schedule-days/" + day.id, {
            method: "PATCH",
            body: {
              start_time: day.start_time,
              end_time: day.end_time,
              break_minutes: day.break_minutes,
            },
          });
        await apiRequest(
          row ? "/work-schedules/" + row.id : "/work-schedules",
          {
            method: row ? "PATCH" : "POST",
            body: {
              name: text(d, "name"),
              description: text(d, "description"),
              is_active: d.has("active"),
            },
          },
        );
        done();
      }}
    >
      <Field
        label="Schedule name"
        required
        name="name"
        defaultValue={row?.name}
      />
      <Field
        label="Description"
        name="description"
        defaultValue={row?.description ?? ""}
      />
      <Field
        label="Active"
        type="checkbox"
        name="active"
        defaultChecked={row?.is_active ?? !!days.length}
      />
      <div className="line">
        <h3>Weekly pattern</h3>
        <strong>
          {Number(hours.reduce((a, b) => a + b, 0).toFixed(2))} h / week
        </strong>
      </div>
      {!days.length ? (
        <p>
          New schedules start without working days. Add days in Django admin
          before assigning the schedule.
        </p>
      ) : (
        days.map((day, i) => {
          const update = (name: string, value: string | number) =>
            set(
              days.map((item, j) =>
                j === i ? { ...item, [name]: value } : item,
              ),
            );
          return (
            <div className="day" key={day.id}>
              <strong>{human(day.day_of_week)}</strong>
              <Field
                label="Start"
                type="time"
                required
                value={day.start_time ?? ""}
                onChange={(e) => update("start_time", e.target.value)}
              />
              <Field
                label="End"
                type="time"
                required
                value={day.end_time ?? ""}
                onChange={(e) => update("end_time", e.target.value)}
              />
              <Field
                label="Break (min)"
                type="number"
                required
                min="0"
                value={day.break_minutes}
                onChange={(e) =>
                  update("break_minutes", Number(e.target.value))
                }
              />
              <span>{hours[i]} h</span>
            </div>
          );
        })
      )}
    </Form>
  );
}
export default function Schedules() {
  const source = useSchedules();
  const [q, search] = useState(""),
    [row, edit] = useState<WorkSchedule | null>();
  const close = () => edit(undefined);
  return (
    <Page
      title="Work schedules"
      actions={<Add onClick={() => edit(null)}>New schedule</Add>}
    >
      <Filters query={q} set={search} />
      <Table
        source={source}
        rows={(source.data ?? []).filter((r) =>
          matches(q, r.name, r.description),
        )}
        open={edit}
        cols={{
          Schedule: (r) => r.name,
          Description: (r) => r.description,
          "Days / week": (r) => r.days.length,
          "Hours / week": (r) => r.total_weekly_hours,
          Status: (r) => <Active value={r.is_active} />,
        }}
      />
      {row !== undefined && (
        <Modal title={row?.name ?? "New schedule"} close={close}>
          <Pattern
            row={row}
            done={() => {
              close();
              source.reload();
            }}
            close={close}
          />
        </Modal>
      )}
    </Page>
  );
}
