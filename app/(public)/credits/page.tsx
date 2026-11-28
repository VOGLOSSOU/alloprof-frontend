import type { Metadata } from "next";
import { SiteShell } from "@/components/marketing/site-shell";

export const metadata: Metadata = { title: "Crédits photos" };

// Les licences CC BY et CC BY-SA imposent de citer l'auteur, la source et la licence.
const PHOTOS = [
  {
    sujet: "Fillette qui fait ses devoirs (accueil)",
    auteur: "Direct Media",
    source: "https://stocksnap.io/photo/child-home-NIUIDH2GSG",
    licence: "CC0 1.0",
    lienLicence: "https://creativecommons.org/publicdomain/zero/1.0/deed.fr",
  },
  {
    sujet: "Classe d'école primaire (accueil)",
    auteur: "Pauline Communication",
    source: "https://commons.wikimedia.org/wiki/File:Lyc%C3%A9e_fran%C3%A7ais_de_Shanghai_%C3%A9l%C3%A8ves_dans_la_classe.jpg",
    licence: "CC BY-SA 4.0",
    lienLicence: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
  },
  {
    sujet: "Élève qui écrit (à propos)",
    auteur: "woodleywonderworks",
    source: "https://commons.wikimedia.org/wiki/File:Home_work_routine.jpg",
    licence: "CC BY 2.0",
    lienLicence: "https://creativecommons.org/licenses/by/2.0/deed.fr",
  },
  {
    sujet: "Lycéens au tableau (à propos)",
    auteur: "Vetadine",
    source: "https://commons.wikimedia.org/wiki/File:Classe_mutuelle.jpg",
    licence: "CC BY-SA 4.0",
    lienLicence: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
  },
];

export default function CreditsPage() {
  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Crédits photos</h1>
        <p className="mt-3 text-muted-foreground">
          Les photos du site sont des photos d&apos;illustration sous licence libre. Les personnes représentées ne sont
          ni des élèves ni des professeurs de Trouve Un Prof. Certaines photos ont été recadrées et redimensionnées.
        </p>
        <ul className="mt-8 divide-y border-y">
          {PHOTOS.map((photo) => (
            <li key={photo.source} className="grid gap-1 py-4 text-sm">
              <p className="font-semibold">{photo.sujet}</p>
              <p className="text-muted-foreground">
                Auteur : {photo.auteur} ·{" "}
                <a href={photo.source} className="underline underline-offset-2 hover:text-foreground" rel="noopener noreferrer">
                  source
                </a>{" "}
                · Licence{" "}
                <a href={photo.lienLicence} className="underline underline-offset-2 hover:text-foreground" rel="noopener noreferrer">
                  {photo.licence}
                </a>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </SiteShell>
  );
}
