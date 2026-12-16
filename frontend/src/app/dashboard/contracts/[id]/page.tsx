"use client";
import { useParams, useRouter } from "next/navigation";
import { ContractForm } from "@/components/contracts/contract-dialog";
import { useContracts } from "@/hooks/useEmployees";
import { Page, State, Empty } from "@/components/workspace";
export default function Contract() {
  const { id } = useParams<{ id: string }>(),
    router = useRouter(),
    contracts = useContracts();
  const row = contracts.data?.find((r) => r.id === id);
  const back = () => router.push("/dashboard/contracts");
  if (contracts.loading || contracts.error) return <State {...contracts} />;
  if (!row) return <Empty>Contract not found</Empty>;
  return (
    <Page title={row.contract_number} sub={row.employee_name}>
      <div className="panel">
        <ContractForm row={row} done={back} cancel={back} />
      </div>
    </Page>
  );
}
