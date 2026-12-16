import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PaiementsClient } from "./paiements-client";

export const metadata: Metadata = { title: "Paiements" };

export default function Page() {
  return (
    <>
      <PageHeader title="Paiements" description="Les paiements que nous avons enregistrés pour vos cours." />
      <Suspense>
        <PaiementsClient />
      </Suspense>
    </>
  );
}
