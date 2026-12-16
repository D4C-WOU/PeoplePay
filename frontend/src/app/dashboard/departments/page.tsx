"use client";
import { useState } from "react";
import {
  useDepartments,
  departmentApi,
  useEmployees,
} from "@/hooks/useEmployees";
import type { Department } from "@/types/employee";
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
} from "@/components/workspace";
export default function Departments() {
  const source = useDepartments(),
    people = useEmployees();
  const [q, search] = useState(""),
    [row, edit] = useState<Department | null>();
  const close = () => edit(undefined);
  return (
    <Page
      title="Departments"
      actions={<Add onClick={() => edit(null)}>New department</Add>}
    >
      <Filters query={q} set={search} />
      <Table
        source={source}
        rows={(source.data ?? []).filter((r) => matches(q, r.name, r.code))}
        open={edit}
        cols={{
          Department: (r) => r.name,
          Code: (r) => r.code,
          Description: (r) => r.description,
          Employees: (r) =>
            people.data?.filter((e) => e.department_id === r.id).length ?? "—",
          Status: (r) => <Active value={r.is_active} />,
        }}
      />
      {row !== undefined && (
        <Modal title={row?.name ?? "New department"} close={close}>
          <Form
            cancel={close}
            save={async (d) => {
              const payload = {
                code: text(d, "code"),
                name: text(d, "name"),
                description: text(d, "desc"),
                is_active: d.has("active"),
              };
              if (row) await departmentApi.update(row.id, payload);
              else await departmentApi.create(payload);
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
            </div>
            <Field
              label="Description"
              name="desc"
              defaultValue={row?.description ?? ""}
            />
            <Field
              type="checkbox"
              label="Active"
              name="active"
              defaultChecked={row?.is_active ?? true}
            />
          </Form>
        </Modal>
      )}
    </Page>
  );
}
