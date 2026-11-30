import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { RequireEmailVerifie } from "@/components/email-verification";
import { NouvelleDemandeForm } from "./nouvelle-demande-form";

export const metadata: Metadata = { title: "Nouvelle demande" };

export default function NouvelleDemandePage() {
  return (
    <RequireEmailVerifie>
      <PageHeader
        title="Nouvelle demande"
        description="Décrivez votre besoin : nous cherchons le professeur pour vous."
      />
      <NouvelleDemandeForm />
    </RequireEmailVerifie>
  );
}
