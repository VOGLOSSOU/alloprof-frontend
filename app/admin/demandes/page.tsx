import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { DemandesTable } from "./demandes-table";

export const metadata: Metadata = { title: "Demandes" };

export default function AdminDemandesPage() {
  return (
    <>
      <PageHeader title="Demandes" description="Les demandes des clients, à qualifier puis à assigner." />
      <DemandesTable />
    </>
  );
}
