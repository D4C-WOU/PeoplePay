"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  useSalaryStructures,
  useSalaryRules,
  salaryRuleApi,
} from "@/hooks/usePayroll";
import { useAuth } from "@/hooks/useAuth";
import { canWritePayroll } from "@/lib/auth";
import type {
  SalaryRule,
  SalaryRuleCategory,
  CalculationType,
} from "@/types/payroll";
import {
  Page,
  Add,
  Table,
  Options,
  Filters,
  Form,
  Field,
  Modal,
  matches,
  text,
  human,
  Select,
  Info,
} from "@/components/workspace";
function value(r: SalaryRule) {
  if (r.calculation_type === "PERCENTAGE") return r.percentage + "%";
  if (r.calculation_type === "FIXED") return r.amount;
  return r.formula;
}
export default function Rules() {
  const params = useSearchParams(),
    write = canWritePayroll(useAuth().user?.role);
  const [id, choose] = useState(params.get("structure") ?? ""),
    [q, search] = useState(""),
    [row, edit] = useState<SalaryRule | null>(),
    [method, set] = useState("FIXED");
  const source = useSalaryRules(id),
    structures = useSalaryStructures();
  const close = () => edit(undefined);
  const opts = structures.data?.map((s) => (
    <option key={s.id} value={s.id}>
      {s.name}
    </option>
  ));
  return (
    <Page
      title="Salary rules"
      sub="Use BASE_SALARY for the contract wage. Formulas can also use earlier rule codes."
      actions={
        write && (
          <Add
            onClick={() => {
              edit(null);
              set("FIXED");
            }}
          >
            New rule
          </Add>
        )
      }
    >
      <Filters query={q} set={search}>
        <select
          aria-label="Filter structure"
          value={id}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All structures</option>
          {opts}
        </select>
      </Filters>
      <Table
        source={source}
        rows={(source.data ?? [])
          .filter((r) => matches(q, r.name, r.code, r.category))
          .sort((a, b) => a.sequence - b.sequence)}
        open={(r) => {
          edit(r);
          set(r.calculation_type);
        }}
        cols={{
          Rule: (r) => r.name,
          Code: (r) => r.code,
          Structure: (r) => r.salary_structure_name,
          Sequence: (r) => r.sequence,
          Category: (r) => human(r.category),
          Method: (r) => human(r.calculation_type),
          Value: value,
        }}
      />
      {row !== undefined && (
        <Modal title={row?.name ?? "New salary rule"} close={close}>
          {write ? (
            <Form
              cancel={close}
              save={async (d) => {
                const formula = text(d, "formula");
                if (
                  method === "FORMULA" &&
                  !/^[A-Za-z0-9._ +*()/\-]+$/.test(formula)
                )
                  throw Error(
                    "Enter a formula with rule codes, numbers and arithmetic operators.",
                  );
                const payload = {
                  salary_structure_id: text(d, "structure"),
                  name: text(d, "name"),
                  code: text(d, "code"),
                  category: text(d, "category") as SalaryRuleCategory,
                  sequence: Number(text(d, "sequence")),
                  calculation_type: method as CalculationType,
                  amount: method === "FIXED" ? Number(text(d, "amount")) : null,
                  percentage:
                    method === "PERCENTAGE"
                      ? Number(text(d, "percentage"))
                      : null,
                  formula,
                };
                if (row) await salaryRuleApi.update(row.id, payload);
                else await salaryRuleApi.create(payload);
                close();
                source.reload();
              }}
            >
              <div className="fields">
                <Select
                  name="structure"
                  label="Salary structure"
                  required
                  defaultValue={row?.salary_structure_id || id}
                >
                  <option value="">Choose structure</option>
                  {opts}
                </Select>
                <Field
                  label="Sequence"
                  type="number"
                  min="0"
                  name="sequence"
                  required
                  defaultValue={row?.sequence ?? 10}
                />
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
                <Select
                  label="Category"
                  name="category"
                  defaultValue={row?.category}
                >
                  <Options
                    items={["BASIC", "ALLOWANCE", "GROSS", "DEDUCTION", "NET"]}
                  />
                </Select>
                <Select
                  label="Method"
                  value={method}
                  onChange={(e) => set(e.target.value)}
                >
                  <Options
                    items={[
                      "FIXED",
                      "FORMULA",
                      ...(row?.calculation_type === "PERCENTAGE"
                        ? ["PERCENTAGE"]
                        : []),
                    ]}
                  />
                </Select>
              </div>
              {method === "FIXED" ? (
                <Field
                  label="Fixed amount"
                  name="amount"
                  type="number"
                  min="0"
                  step=".01"
                  required
                  defaultValue={row?.amount ?? ""}
                />
              ) : method === "FORMULA" ? (
                <Field
                  label="Formula"
                  name="formula"
                  placeholder="BASIC * 0.20"
                  required
                  defaultValue={row?.formula ?? ""}
                />
              ) : (
                <Field
                  label="Percentage of existing base rule"
                  name="percentage"
                  required
                  type="number"
                  min="0"
                  max="100"
                  step=".01"
                  defaultValue={row?.percentage ?? ""}
                />
              )}
              {!row && (
                <p>
                  For a percentage, use a formula such as BASIC * 0.20. New
                  percentage rules require a base that can only be assigned in
                  Django admin.
                </p>
              )}
            </Form>
          ) : (
            row && (
              <Info
                values={{
                  Structure: row.salary_structure_name,
                  Code: row.code,
                  Sequence: row.sequence,
                  Category: human(row.category),
                  Method: human(row.calculation_type),
                  Value: value(row),
                }}
              />
            )
          )}
        </Modal>
      )}
    </Page>
  );
}
