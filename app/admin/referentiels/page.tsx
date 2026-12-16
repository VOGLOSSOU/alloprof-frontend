import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Referentiels } from "./referentiels";

export const metadata: Metadata = { title: "Référentiels" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Référentiels"
        description="Les villes, matières et niveaux proposés dans les formulaires. Désactiver un élément le masque des nouveaux formulaires sans toucher à l'historique."
      />
      <Referentiels />
    </>
  );
}
