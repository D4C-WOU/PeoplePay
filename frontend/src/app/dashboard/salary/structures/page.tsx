"use client";
import { useState } from "react";
import Link from "next/link";
import { useSalaryStructures, salaryStructureApi } from "@/hooks/usePayroll";
import { useContracts } from "@/hooks/useEmployees";
import { useAuth } from "@/hooks/useAuth";
import { canWritePayroll } from "@/lib/auth";
import type { SalaryStructure } from "@/types/payroll";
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
  Info,
} from "@/components/workspace";
export default function Structures() {
  const source = useSalaryStructures(),
    contracts = useContracts(),
    write = canWritePayroll(useAuth().user?.role);
  const [q, search] = useState(""),
    [row, edit] = useState<SalaryStructure | null>();
  const close = () => edit(undefined);
  return (
    <Page
      title="Salary structures"
      actions={write && <Add onClick={() => edit(null)}>New structure</Add>}
    >
      <Filters query={q} set={search} />
      <Table
        source={source}
        rows={(source.data ?? []).filter((r) => matches(q, r.name, r.code))}
        open={edit}
        cols={{
          Structure: (r) => r.name,
          Code: (r) => r.code,
          Currency: (r) => r.currency,
          Rules: (r) => r.rule_count,
          "Active contracts": (r) =>
            contracts.data?.filter(
              (c) => c.salary_structure_id === r.id && c.status === "ACTIVE",
            ).length,
          Status: (r) => <Active value={r.is_active} />,
        }}
      />
      {row !== undefined && (
        <Modal title={row?.name ?? "New structure"} close={close}>
          {row && (
            <Link
              className="link"
              href={"/dashboard/salary/rules?structure=" + row.id}
            >
              View salary rules ({row.rule_count})
            </Link>
          )}
          {write ? (
            <Form
              cancel={close}
              save={async (d) => {
                const payload = {
                  code: text(d, "code"),
                  name: text(d, "name"),
                  description: text(d, "desc"),
                  currency: text(d, "currency").toUpperCase(),
                  is_active: d.has("active"),
                };
                if (row) await salaryStructureApi.update(row.id, payload);
                else await salaryStructureApi.create(payload);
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
                <Field
                  label="Currency"
                  name="currency"
                  required
                  pattern="[A-Za-z]{3}"
                  defaultValue={row?.currency ?? "INR"}
                />
                <Field
                  label="Description"
                  name="desc"
                  defaultValue={row?.description ?? ""}
                />
              </div>
              <Field
                type="checkbox"
                label="Active"
                name="active"
                defaultChecked={row?.is_active ?? true}
              />
            </Form>
          ) : (
            <Info
              values={{
                Code: row?.code,
                Currency: row?.currency,
                Description: row?.description,
              }}
            />
          )}
        </Modal>
      )}
    </Page>
  );
}
