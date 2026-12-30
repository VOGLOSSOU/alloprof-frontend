"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCwIcon } from "lucide-react";
import { Symbole } from "@/components/logo";
import { Button } from "@/components/ui/button";

/** Erreur inattendue dans une page : message en français et nouvel essai, sans quitter le site. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // En production, Next ne transmet qu'un identifiant : utile pour retrouver l'erreur dans les logs.
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main className="mx-auto flex min-h-[70svh] w-full max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <Symbole taille={56} />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">Un problème est survenu</h1>
      <p className="mt-3 text-muted-foreground">
        Cette page n&apos;a pas pu s&apos;afficher. Réessayez dans un instant ; si le problème continue, contactez
        Trouve Un Prof.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" className="h-12 px-6" onClick={() => retry()}>
          <RotateCwIcon />
          Réessayer
        </Button>
        <Button asChild size="lg" variant="outline" className="h-12 px-6">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </div>
      {digest && <p className="mt-6 text-xs text-muted-foreground">Référence de l&apos;erreur : {digest}</p>}
    </main>
  );
}
