import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Symbole } from "@/components/logo";
import { SiteShell } from "@/components/marketing/site-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page introuvable" };

/** Toute adresse inconnue du site, et les notFound() des pages. */
export default function NotFound() {
  return (
    <SiteShell>
      <section className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-20 text-center sm:py-28">
        <Symbole taille={64} />
        <p className="mt-6 text-sm font-semibold text-primary">Erreur 404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Cette page n&apos;existe pas</h1>
        <p className="mt-4 text-muted-foreground">
          Le lien est peut-être incomplet, ou la page a été déplacée. Vérifiez l&apos;adresse ou repartez de
          l&apos;accueil.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="h-12 px-6">
            <Link href="/">
              <ArrowLeftIcon />
              Retour à l&apos;accueil
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 px-6">
            <Link href="/connexion">Se connecter</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
