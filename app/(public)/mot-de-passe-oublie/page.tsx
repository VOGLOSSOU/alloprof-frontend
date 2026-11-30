import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { MotDePasseOublieForm } from "./mot-de-passe-oublie-form";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function MotDePasseOubliePage() {
  return (
    <AuthCard
      title="Mot de passe oublié"
      description="Saisissez l'adresse email de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe."
      footer={
        <Link href="/connexion" className="font-medium text-primary underline-offset-4 hover:underline">
          Retour à la connexion
        </Link>
      }
    >
      <MotDePasseOublieForm />
    </AuthCard>
  );
}
