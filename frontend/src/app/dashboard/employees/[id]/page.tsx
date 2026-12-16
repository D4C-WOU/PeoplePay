"use client";
import { useParams } from "next/navigation";
import { EmployeeForm } from "@/components/employees/employee-form";
import { useEmployee } from "@/hooks/useEmployees";
import { State } from "@/components/workspace";
export default function Employee() {
  const employee = useEmployee(useParams<{ id: string }>().id);
  return employee.data ? (
    <EmployeeForm employee={employee.data} />
  ) : (
    <State {...employee} />
  );
}
