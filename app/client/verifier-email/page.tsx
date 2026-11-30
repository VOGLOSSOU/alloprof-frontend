import { Suspense } from "react";
import type { Metadata } from "next";
import { VerifierEmail } from "./verifier-email";

export const metadata: Metadata = { title: "Confirmer votre email" };

export default function VerifierEmailPage() {
  return (
    <Suspense>
      <VerifierEmail />
    </Suspense>
  );
}
