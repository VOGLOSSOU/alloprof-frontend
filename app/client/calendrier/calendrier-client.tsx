"use client";

import { DecalerCours } from "@/components/planning-famille";

import { useState } from "react";
import { formatHeure, nomComplet } from "@/lib/format";
import { useClientSeances } from "@/hooks/use-espace";
import { CalendrierMois, periodeCourante, ResumeSeances } from "@/components/calendrier-mois";
import { SeanceBadge } from "@/components/seance-badge";
import { ErrorState, ListSkeleton } from "@/components/states";

export function CalendrierClient() {
  const [periode, setPeriode] = useState(periodeCourante);
  const query = useClientSeances(periode);

  if (query.isPending) return <ListSkeleton count={2} className="h-48" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">Horaires de Paris. Sélectionnez un jour pour déplacer un cours.</p>
      <ResumeSeances seances={query.data} />
      <CalendrierMois
        periode={periode}
        onPeriodeChange={setPeriode}
        seances={query.data}
        isFetching={query.isFetching}
        renderSeance={(seance) => (
          <div className="flex items-start justify-between gap-3 rounded-xl border bg-card p-3 text-sm">
            <div className="grid gap-0.5">
              <span className="font-medium">
                {formatHeure(seance.heureDebut)} - {formatHeure(seance.heureFin)}
              </span>
              <span className="text-muted-foreground">avec {nomComplet(seance.assignation.professeur.user)}</span>
              <DecalerCours seance={seance} />
              {seance.motifAnnulation && <span className="text-muted-foreground">Motif : {seance.motifAnnulation}</span>}
            </div>
            <SeanceBadge seance={seance} />
          </div>
        )}
      />
    </div>
  );
}
