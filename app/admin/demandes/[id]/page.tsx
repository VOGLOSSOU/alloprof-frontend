import type { Metadata } from "next";
import { DemandeAdminDetailView } from "./demande-admin-detail";

export const metadata: Metadata = { title: "Demande" };

export default function AdminDemandePage() {
  return <DemandeAdminDetailView />;
}
