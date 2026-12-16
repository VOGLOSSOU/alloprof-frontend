"use client";

import { useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, format, getISODay, startOfMonth } from "date-fns";
import { fr } from "date-fns/locale";
import { ChevronLeftIcon, ChevronRightIcon, Loader2Icon } from "lucide-react";
import { aujourdhui, formatDate } from "@/lib/format";
import { MAX_TENTATIVES, STATUT_SEANCE, type Tone } from "@/lib/labels";
import type { Seance } from "@/lib/types";
import type { Periode } from "@/hooks/use-espace";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SeanceCalendrier = Pick<Seance, "id" | "dateSeance" | "heureDebut" | "statut" | "tentativesEchouees">;

const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const POINT: Record<Tone, string> = {
  blue: "bg-blue-500",
  green: "bg-green-600",
  red: "bg-red-500",
  orange: "bg-orange-500",
  gray: "bg-slate-400",
  grayLight: "bg-slate-300",
};

/** Mois de la date du jour (fuseau de l'application). */
export function periodeCourante(): Periode {
  const [annee, mois] = aujourdhui().split("-").map(Number);
  return { annee, mois };
}

export function decalerPeriode({ annee, mois }: Periode, n: number): Periode {
  const date = addMonths(new Date(annee, mois - 1, 1), n);
  return { annee: date.getFullYear(), mois: date.getMonth() + 1 };
}

/** "décembre 2026" */
export function libellePeriode({ annee, mois }: Periode) {
  return format(new Date(annee, mois - 1, 1), "MMMM yyyy", { locale: fr });
}

export function toneSeance(seance: Pick<Seance, "statut" | "tentativesEchouees">): Tone {
  if (seance.statut === "PREVUE" && seance.tentativesEchouees >= MAX_TENTATIVES) return "orange";
  return STATUT_SEANCE[seance.statut].tone;
}

/** Sélecteur Mois précédent / suivant. */
export function NavigationMois({ periode, onChange }: { periode: Periode; onChange: (periode: Periode) => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Button variant="outline" size="icon" aria-label="Mois précédent" onClick={() => onChange(decalerPeriode(periode, -1))}>
        <ChevronLeftIcon />
      </Button>
      <span className="font-semibold capitalize">{libellePeriode(periode)}</span>
      <Button variant="outline" size="icon" aria-label="Mois suivant" onClick={() => onChange(decalerPeriode(periode, 1))}>
        <ChevronRightIcon />
      </Button>
    </div>
  );
}

/**
 * Grille du mois (lundi en premier), une pastille par séance colorée selon son statut.
 * Un clic sur un jour affiche ses séances sous la grille, rendues par `renderSeance`.
 */
export function CalendrierMois<T extends SeanceCalendrier>({
  periode,
  onPeriodeChange,
  seances,
  isFetching,
  renderSeance,
  vide = "Aucune séance ce jour-là.",
}: {
  periode: Periode;
  onPeriodeChange: (periode: Periode) => void;
  seances: T[];
  isFetching?: boolean;
  renderSeance: (seance: T) => React.ReactNode;
  vide?: string;
}) {
  const today = aujourdhui();
  const debut = startOfMonth(new Date(periode.annee, periode.mois - 1, 1));
  const jours = eachDayOfInterval({ start: debut, end: endOfMonth(debut) }).map((d) => format(d, "yyyy-MM-dd"));
  const [choisi, setChoisi] = useState<string | null>(null);
  // Jour affiché : le jour cliqué s'il est dans ce mois, sinon aujourd'hui s'il en fait partie.
  const jourAffiche = choisi && jours.includes(choisi) ? choisi : jours.includes(today) ? today : null;

  const parJour = new Map<string, T[]>();
  for (const seance of seances) parJour.set(seance.dateSeance, [...(parJour.get(seance.dateSeance) ?? []), seance]);
  for (const liste of parJour.values()) liste.sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));
  const decalage = getISODay(debut) - 1;
  const duJour = jourAffiche ? (parJour.get(jourAffiche) ?? []) : [];

  return (
    <div className="grid gap-4">
      <div className="relative">
        <NavigationMois
          periode={periode}
          onChange={(p) => {
            setChoisi(null);
            onPeriodeChange(p);
          }}
        />
        {isFetching && (
          <Loader2Icon className="absolute top-2.5 right-12 size-4 animate-spin text-muted-foreground" aria-label="Chargement" />
        )}
      </div>

      <div className="rounded-xl border bg-card p-2">
        <div className="grid grid-cols-7 text-center text-xs font-medium text-muted-foreground">
          {JOURS.map((jour) => (
            <div key={jour} className="py-1.5">
              {jour}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: decalage }, (_, i) => (
            <div key={`vide-${i}`} />
          ))}
          {jours.map((jour) => {
            const liste = parJour.get(jour) ?? [];
            const selectionne = jour === jourAffiche;
            return (
              <button
                key={jour}
                type="button"
                onClick={() => setChoisi(jour)}
                aria-pressed={selectionne}
                aria-label={`${formatDate(jour, "EEEE d MMMM")}, ${liste.length} séance(s)`}
                className={cn(
                  "flex h-12 flex-col items-center justify-start gap-1 rounded-lg pt-1.5 text-sm transition-colors hover:bg-muted",
                  jour === today && "font-bold text-primary",
                  selectionne && "bg-primary/10 ring-1 ring-primary",
                )}
              >
                {Number(jour.slice(8))}
                <span className="flex gap-0.5">
                  {liste.slice(0, 4).map((seance) => (
                    <span key={seance.id} className={cn("size-1.5 rounded-full", POINT[toneSeance(seance)])} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {jourAffiche && (
        <section className="grid gap-2" aria-live="polite">
          <h3 className="text-sm font-semibold capitalize">{formatDate(jourAffiche, "EEEE d MMMM")}</h3>
          {duJour.length === 0 ? (
            <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">{vide}</p>
          ) : (
            <ul className="grid gap-2">
              {duJour.map((seance) => (
                <li key={seance.id}>{renderSeance(seance)}</li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

/** Compteurs du mois par statut. */
export function ResumeSeances({ seances }: { seances: Pick<Seance, "statut">[] }) {
  const compte = (statut: Seance["statut"]) => seances.filter((s) => s.statut === statut).length;
  const cases: { label: string; valeur: number; tone: Tone }[] = [
    { label: "Effectuées", valeur: compte("EFFECTUEE"), tone: "green" },
    { label: "Prévues", valeur: compte("PREVUE"), tone: "blue" },
    { label: "Manquées", valeur: compte("MANQUEE"), tone: "red" },
    { label: "Annulées", valeur: compte("ANNULEE"), tone: "gray" },
  ];
  return (
    <div className="grid grid-cols-4 gap-2">
      {cases.map(({ label, valeur, tone }) => (
        <div key={label} className="rounded-xl border bg-card p-2 text-center">
          <div className="text-xl font-semibold">{valeur}</div>
          <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
            <span className={cn("size-1.5 rounded-full", POINT[tone])} />
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}
