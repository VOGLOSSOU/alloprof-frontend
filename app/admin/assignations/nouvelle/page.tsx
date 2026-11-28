import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { AssignationNouvelle } from "./assignation-form";

export const metadata: Metadata = { title: "Nouvelle assignation" };

export default function NouvelleAssignationPage() {
  return (
    <>
      <PageHeader
        title="Nouvelle assignation"
        description="Le planning crée les séances du mois en cours et du mois suivant, et prévient le client et le professeur."
      />
      <AssignationNouvelle />
    </>
  );
}
