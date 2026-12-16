import type { Metadata } from "next";
import { ClientFiche } from "./client-fiche";

export const metadata: Metadata = { title: "Client" };

export default function Page() {
  return <ClientFiche />;
}
