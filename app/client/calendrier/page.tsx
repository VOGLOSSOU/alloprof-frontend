import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { CalendrierClient } from "./calendrier-client";

export const metadata: Metadata = { title: "Calendrier" };

export default function Page() {
  return (
    <>
      <PageHeader title="Calendrier" description="Vos séances du mois, et ce qu'elles sont devenues." />
      <CalendrierClient />
    </>
  );
}
