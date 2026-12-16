import type { Employee, Contract } from "../types/employee";

export type Scope = {
  name: string;
  period_start: string;
  period_end: string;
  payment_date: string;
  salary_structure_id: string;
};

export function eligibleEmployees(
  people: Employee[],
  contracts: Contract[],
  scope: Scope,
) {
  // Django selects contracts by date before comparing structures. Two covering
  // records are ambiguous even when only one matches the chosen structure.
  const covering = new Map<string, Contract[]>();
  for (const contract of contracts) {
    if (
      contract.start_date > scope.period_start ||
      (contract.end_date && contract.end_date < scope.period_end)
    )
      continue;
    const group = covering.get(contract.employee_id) ?? [];
    group.push(contract);
    covering.set(contract.employee_id, group);
  }
  return people.flatMap((p) => {
    const candidates = covering.get(p.id);
    if (p.status === "TERMINATED" || candidates?.length !== 1) return [];
    const [contract] = candidates;
    if (
      contract.status !== "ACTIVE" ||
      contract.salary_structure_id !== scope.salary_structure_id
    )
      return [];
    return [{ ...p, contract }];
  });
}
