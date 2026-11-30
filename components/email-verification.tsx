"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MailWarningIcon } from "lucide-react";
import { FullPageLoader, useUser } from "@/lib/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export const PAGE_VERIFICATION = "/client/verifier-email";

/** Lien vers la page de vérification, avec retour vers `next` une fois l'email confirmé. */
export function lienVerification(next?: string) {
  return next ? `${PAGE_VERIFICATION}?next=${encodeURIComponent(next)}` : PAGE_VERIFICATION;
}

/** Rappel affiché dans l'espace client tant que l'email n'est pas confirmé. */
export function BandeauEmailNonVerifie() {
  const user = useUser();
  const pathname = usePathname();
  if (user.role !== "CLIENT" || user.emailVerifieLe || pathname.startsWith(PAGE_VERIFICATION)) return null;

  return (
    <Alert className="mb-4 border-amber-300 bg-amber-50 text-amber-900">
      <MailWarningIcon />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-amber-900">
        <span>Confirmez votre adresse email pour pouvoir envoyer une demande.</span>
        <Button asChild size="sm">
          <Link href={lienVerification(pathname)}>Confirmer mon email</Link>
        </Button>
      </AlertDescription>
    </Alert>
  );
}

/** Réservé aux clients dont l'email est confirmé : sinon, direction la page de vérification. */
export function RequireEmailVerifie({ children }: { children: React.ReactNode }) {
  const user = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const verifie = Boolean(user.emailVerifieLe);

  useEffect(() => {
    if (!verifie) router.replace(lienVerification(pathname));
  }, [verifie, pathname, router]);

  if (!verifie) return <FullPageLoader />;
  return <>{children}</>;
}
