import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ListSkeleton } from "@/components/states";
import { ClientsTable } from "./clients-table";

export const metadata: Metadata = { title: "Clients" };

export default function Page() {
  return (
    <>
      <PageHeader title="Clients" description="Les familles et élèves inscrits sur la plateforme." />
      <Suspense fallback={<ListSkeleton count={5} className="h-12" />}>
        <ClientsTable />
      </Suspense>
    </>
  );
}
