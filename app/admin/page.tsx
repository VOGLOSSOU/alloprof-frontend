import type { Metadata } from "next";
import { TableauDeBord } from "./tableau-de-bord";

export const metadata: Metadata = { title: "Tableau de bord" };

export default function Page() {
  return <TableauDeBord />;
}
