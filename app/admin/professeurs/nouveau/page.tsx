import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ProfesseurForm } from "./professeur-form";

export const metadata: Metadata = { title: "Nouveau professeur" };

export default function NouveauProfesseurPage() {
  return (
    <>
      <PageHeader title="Nouveau professeur" />
      <ProfesseurForm />
    </>
  );
}
