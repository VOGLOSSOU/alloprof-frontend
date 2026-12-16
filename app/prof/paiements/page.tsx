import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PaiementsProf } from "./paiements-prof";

export const metadata: Metadata = { title: "Paiements" };

export default function Page() {
  return (
    <>
      <PageHeader title="Paiements" description="Les paiements reçus pour vos missions." />
      <Suspense>
        <PaiementsProf />
      </Suspense>
    </>
  );
}
