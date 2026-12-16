import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { MissionsProf } from "./missions-prof";

export const metadata: Metadata = { title: "Mes missions" };

export default function Page() {
  return (
    <>
      <PageHeader title="Mes missions" description="Vos élèves, leur adresse et votre planning." />
      <MissionsProf />
    </>
  );
}
