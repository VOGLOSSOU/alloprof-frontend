import type { Metadata } from "next";
import { ProfAujourdhui } from "./prof-aujourdhui";

export const metadata: Metadata = { title: "Aujourd'hui" };

export default function Page() {
  return <ProfAujourdhui />;
}
