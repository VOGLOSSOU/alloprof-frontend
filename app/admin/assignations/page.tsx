import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ListSkeleton } from "@/components/states";
import { AssignationsTable } from "./assignations-table";

export const metadata: Metadata = { title: "Assignations" };

export default function Page() {
  return (
    <>
      <PageHeader title="Assignations" description="Les missions en cours : un professeur, un client, un planning." />
      <Suspense fallback={<ListSkeleton count={5} className="h-12" />}>
        <AssignationsTable />
      </Suspense>
    </>
  );
}
