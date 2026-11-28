import type { Metadata } from "next";
import { AssignationDetail } from "./assignation-detail";

export const metadata: Metadata = { title: "Assignation" };

export default function AssignationPage() {
  return <AssignationDetail />;
}
