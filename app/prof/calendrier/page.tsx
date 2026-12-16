import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { CalendrierProf } from "./calendrier-prof";

export const metadata: Metadata = { title: "Calendrier" };

export default function Page() {
  return (
    <>
      <PageHeader title="Calendrier" description="Vos séances du mois : votre paiement dépend des séances effectuées." />
      <CalendrierProf />
    </>
  );
}
