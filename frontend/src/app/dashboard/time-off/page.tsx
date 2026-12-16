"use client";
import { useState } from "react";
import { useTimeOffTypes, timeOffApi } from "@/hooks/useTimeOff";
import { apiRequest } from "@/lib/api";
import type { TimeOffType } from "@/types/time-off";
import {
  Page,
  Add,
  Table,
  Active,
  Filters,
  Form,
  Field,
  Modal,
  Select,
  Options,
  matches,
  text,
  human,
} from "@/components/workspace";
export default function Types() {
  const source = useTimeOffTypes();
  const [q, search] = useState(""),
    [row, edit] = useState<TimeOffType | null>();
  const close = () => edit(undefined);
  return (
    <Page
      title="Time off types"
      actions={<Add onClick={() => edit(null)}>New type</Add>}
    >
      <Filters query={q} set={search} />
      <Table
        source={source}
        rows={(source.data ?? []).filter((r) => matches(q, r.name, r.code))}
        open={edit}
        cols={{
          Type: (r) => r.name,
          Code: (r) => r.code,
          Unit: (r) => human(r.unit),
          Allocation: (r) => (r.requires_allocation ? "Required" : "None"),
          Approval: (r) => (r.requires_approval ? "Required" : "Automatic"),
          Payroll: (r) => (r.affects_payroll ? "Yes" : "No"),
          Status: (r) => <Active value={r.is_active} />,
        }}
      />
      {row !== undefined && (
        <Modal title={row?.name ?? "New time off type"} close={close}>
          <Form
            cancel={close}
            save={async (d) => {
              const body = {
                code: text(d, "code"),
                name: text(d, "name"),
                description: text(d, "desc"),
                unit: text(d, "unit"),
                requires_allocation: d.has("allocation"),
                requires_approval: d.has("approval"),
                affects_payroll: d.has("payroll"),
                is_active: d.has("active"),
              };
              if (row)
                await apiRequest("/time-off/types/" + row.id, {
                  method: "PATCH",
                  body,
                });
              else await timeOffApi.createType(body);
              close();
              source.reload();
            }}
          >
            <div className="fields">
              <Field
                label="Name"
                name="name"
                required
                defaultValue={row?.name}
              />
              <Field
                label="Code"
                name="code"
                required
                defaultValue={row?.code}
              />
              <Select label="Unit" name="unit" defaultValue={row?.unit}>
                <Options items={["DAYS", "HOURS"]} />
              </Select>
              <Field
                label="Description"
                name="desc"
                defaultValue={row?.description ?? ""}
              />
              <Field
                type="checkbox"
                label="Requires approval"
                name="approval"
                defaultChecked={row?.requires_approval ?? true}
              />
              <Field
                type="checkbox"
                label="Requires allocation"
                name="allocation"
                defaultChecked={row?.requires_allocation ?? true}
              />
              <Field
                type="checkbox"
                label="Affects payroll"
                name="payroll"
                defaultChecked={row?.affects_payroll}
              />
              <Field
                type="checkbox"
                label="Active"
                name="active"
                defaultChecked={row?.is_active ?? true}
              />
            </div>
          </Form>
        </Modal>
      )}
    </Page>
  );
}
