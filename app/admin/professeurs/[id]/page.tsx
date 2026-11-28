import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Professeur" };

// Fiche prof (modification, sexe, nouveau lien d'invitation, suspension) : étape 5.
export default function ProfesseurPage() {
  return <ComingSoon title="Fiche professeur" etape={5} />;
}
