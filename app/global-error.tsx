"use client";

import "./globals.css";

/** Dernier recours : erreur dans la mise en page racine. Remplace tout le document, d'où <html> et <body>. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fr">
      <body className="flex min-h-svh items-center justify-center bg-background p-6 text-center font-sans text-foreground">
        <title>Un problème est survenu · Trouve Un Prof</title>
        <main className="grid max-w-md justify-items-center gap-4">
          <h1 className="text-2xl font-semibold">Un problème est survenu</h1>
          <p className="text-muted-foreground">Le site n&apos;a pas pu s&apos;afficher. Réessayez dans un instant.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="h-12 rounded-lg bg-primary px-6 font-medium text-primary-foreground"
            >
              Réessayer
            </button>
            {/* Lien classique : la navigation du site peut être celle qui a planté. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="flex h-12 items-center rounded-lg border px-6 font-medium">
              Retour à l&apos;accueil
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
