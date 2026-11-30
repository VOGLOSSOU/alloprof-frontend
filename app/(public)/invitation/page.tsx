import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCard } from "@/components/auth-card";
import { InvitationForm } from "./invitation-form";

export const metadata: Metadata = { title: "Activer mon compte" };

// Lien reçu par email ou WhatsApp (FRONT_URL/invitation?token=...) : route imposée par le backend.
export default function InvitationPage() {
  return (
    <AuthCard
      title="Bienvenue sur Trouve Un Prof"
      description="Choisissez votre mot de passe pour activer votre compte professeur."
    >
      <Suspense>
        <InvitationForm />
      </Suspense>
    </AuthCard>
  );
}
