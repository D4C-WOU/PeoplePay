"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, FileText, CalendarDays, CalendarCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useUsers } from "@/hooks/useUsers";
import {
  useEmployees,
  useDepartments,
  useSchedules,
  useContracts,
  employeeApi,
} from "@/hooks/useEmployees";
import { useAttendance } from "@/hooks/useAttendance";
import { useAllocations, useTimeOffRequests } from "@/hooks/useTimeOff";
import {
  Field,
  Form,
  Page,
  Options,
  Select,
  State,
  Status,
  text,
} from "@/components/workspace";
import type { Employee, EmployeeType, EmployeeStatus } from "@/types/employee";

function Related({ id }: { id: string }) {
  const params = { employee_id: id };
  const items = [
    ["Contracts", "contracts", FileText, useContracts(params)],
    ["Attendance", "attendance", Clock, useAttendance(params)],
    ["Time off", "time-off/requests", CalendarDays, useTimeOffRequests(params)],
    [
      "Allocations",
      "time-off/allocations",
      CalendarCheck,
      useAllocations(params),
    ],
  ] as const;
  return (
    <div className="related">
      {items.map(([label, url, Icon, source]) => (
        <Link key={url} href={`/dashboard/${url}?employee=${id}`}>
          <Icon />
          {label}
          <strong>{source.data?.length ?? "—"}</strong>
        </Link>
      ))}
    </div>
  );
}
export function EmployeeForm({ employee: r }: { employee?: Employee }) {
  const router = useRouter(),
    admin = useAuth().user?.role === "ADMIN";
  const employees = useEmployees(),
    depts = useDepartments(),
    schedules = useSchedules(),
    users = useUsers(admin);
  const back = () => router.push("/dashboard/employees");
  const pending = [employees, depts, schedules, users].find(
    (s) => s.loading || s.error,
  );
  if (pending) return <State {...pending} />;
  const available = users.data?.filter(
    (u) =>
      String(u.id) === r?.user_id ||
      !employees.data?.some((e) => e.user_id === String(u.id)),
  );
  return (
    <Page
      title={r?.full_name ?? "New employee"}
      sub={
        r
          ? [r.employee_number, r.job_title, r.department_name].join(" · ")
          : "Link an existing account to an employee profile."
      }
      actions={r && <Status status={r.status} />}
    >
      {r && <Related id={r.id} />}
      <div className="panel">
        <Form
          label={r ? "Save changes" : "Create employee"}
          cancel={back}
          save={async (d) => {
            const get = (k: string) => text(d, k);
            if (
              get("termination_date") &&
              get("termination_date") < get("hire_date")
            )
              throw Error("Termination must follow the hire date.");
            const payload = {
              employee_number: get("employee_number"),
              first_name: get("first_name"),
              last_name: get("last_name"),
              hire_date: get("hire_date"),
              termination_date: get("termination_date") || null,
              date_of_birth: get("date_of_birth") || null,
              department_id: get("department"),
              work_schedule_id: get("work_schedule"),
              manager_id: get("manager") || null,
              job_title: get("job_title"),
              status: get("status") as EmployeeStatus,
              employee_type: get("employee_type") as EmployeeType,
              user_id: get("user") || undefined,
              phone: get("phone"),
              address: get("address"),
              bank_name: get("bank_name"),
              bank_account_number: get("bank_account_number"),
              bank_ifsc: get("bank_ifsc"),
              emergency_contact_name: get("emergency_contact_name"),
              emergency_contact_phone: get("emergency_contact_phone"),
            };
            if (r) await employeeApi.update(r.id, payload);
            else await employeeApi.create(payload);
            back();
          }}
        >
          <h2>Work information</h2>
          <div className="fields">
            <Field
              name="employee_number"
              label="Employee number"
              defaultValue={r?.employee_number}
              required
            />
            {admin ? (
              <Select
                name="user"
                label="Linked account"
                defaultValue={r?.user_id ?? ""}
                required
              >
                <option value="">Select an account</option>
                {available?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username} · {u.email}
                  </option>
                ))}
              </Select>
            ) : (
              <Field
                type="number"
                min="1"
                name="user"
                label="Account ID from administrator"
                defaultValue={r?.user_id ?? ""}
                readOnly={!!r}
                required
              />
            )}
            <Field
              name="first_name"
              label="First name"
              defaultValue={r?.first_name}
              required
            />
            <Field
              name="last_name"
              label="Last name"
              defaultValue={r?.last_name}
              required
            />
            <Field
              name="job_title"
              label="Job title"
              defaultValue={r?.job_title ?? ""}
              required
            />
            <Select
              name="department"
              label="Department"
              defaultValue={r?.department_id ?? ""}
              required
            >
              <option value="">Select department</option>
              {depts.data?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select
              name="manager"
              label="Manager"
              defaultValue={r?.manager_id ?? ""}
            >
              <option value="">No manager</option>
              {employees.data
                ?.filter((e) => e.id !== r?.id)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.full_name}
                  </option>
                ))}
            </Select>
            <Select
              name="work_schedule"
              label="Work schedule"
              defaultValue={r?.work_schedule_id ?? ""}
              required
            >
              <option value="">Select schedule</option>
              {schedules.data
                ?.filter(
                  (s) =>
                    s.id === r?.work_schedule_id ||
                    (s.is_active && s.days.length),
                )
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.total_weekly_hours} h
                  </option>
                ))}
            </Select>
            <Select
              name="employee_type"
              label="Employee type"
              defaultValue={r?.employee_type}
            >
              <Options
                items={["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]}
              />
            </Select>
            <Select name="status" label="Status" defaultValue={r?.status}>
              <Options items={["ACTIVE", "ON_LEAVE", "TERMINATED"]} />
            </Select>
            <Field
              type="date"
              name="hire_date"
              label="Hire date"
              defaultValue={r?.hire_date}
              required
            />
            <Field
              type="date"
              name="termination_date"
              label="Termination date"
              defaultValue={r?.termination_date ?? ""}
            />
          </div>
          <h2>Private information</h2>
          <div className="fields">
            <Field name="phone" label="Phone" defaultValue={r?.phone ?? ""} />
            <Field
              type="date"
              name="date_of_birth"
              label="Date of birth"
              defaultValue={r?.date_of_birth ?? ""}
            />
            <Field
              name="address"
              label="Address"
              defaultValue={r?.address ?? ""}
            />
            <Field
              name="emergency_contact_name"
              label="Emergency contact"
              defaultValue={r?.emergency_contact_name ?? ""}
            />
            <Field
              name="emergency_contact_phone"
              label="Emergency phone"
              defaultValue={r?.emergency_contact_phone ?? ""}
            />
          </div>
          <h2>Bank details</h2>
          <div className="fields">
            <Field
              name="bank_name"
              label="Bank"
              defaultValue={r?.bank_name ?? ""}
            />
            <Field
              name="bank_account_number"
              label="Account number"
              defaultValue={r?.bank_account_number ?? ""}
            />
            <Field
              name="bank_ifsc"
              label="IFSC"
              defaultValue={r?.bank_ifsc ?? ""}
            />
          </div>
        </Form>
      </div>
    </Page>
  );
}
