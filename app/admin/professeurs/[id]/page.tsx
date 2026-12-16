import type { Metadata } from "next";
import { ProfesseurFiche } from "./professeur-fiche";

export const metadata: Metadata = { title: "Professeur" };

export default function Page() {
  return <ProfesseurFiche />;
}
