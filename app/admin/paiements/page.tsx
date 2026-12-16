import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ListSkeleton } from "@/components/states";
import { PaiementsTable } from "./paiements-table";

export const metadata: Metadata = { title: "Paiements" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Paiements"
        description="Tous les paiements enregistrés. Pour en saisir un, ouvrez l'assignation concernée (onglet Récap et paiements)."
      />
      <Suspense fallback={<ListSkeleton count={5} className="h-12" />}>
        <PaiementsTable />
      </Suspense>
    </>
  );
}
