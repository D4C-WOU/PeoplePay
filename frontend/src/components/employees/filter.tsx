import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useEmployees } from "@/hooks/useEmployees";

export function useEmployeeFilter() {
  const params = useSearchParams(),
    employees = useEmployees();
  const [id, set] = useState(params.get("employee") ?? "");
  return {
    id,
    employees,
    selector: (
      <select
        aria-label="Filter employee"
        value={id}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">All employees</option>
        {employees.data?.map((e) => (
          <option value={e.id} key={e.id}>
            {e.full_name}
          </option>
        ))}
      </select>
    ),
  };
}
