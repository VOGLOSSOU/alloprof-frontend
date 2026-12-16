"use client";

import { useState } from "react";
import { matieresDemande } from "@/lib/demande";
import { formatHeure, nomComplet } from "@/lib/format";
import { useProfSeances } from "@/hooks/use-espace";
import { CalendrierMois, periodeCourante, ResumeSeances } from "@/components/calendrier-mois";
import { SeanceBadge } from "@/components/seance-badge";
import { ErrorState, ListSkeleton } from "@/components/states";

export function CalendrierProf() {
  const [periode, setPeriode] = useState(periodeCourante);
  const query = useProfSeances(periode);

  if (query.isPending) return <ListSkeleton count={2} className="h-48" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  return (
    <div className="grid gap-4">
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
              <span className="text-muted-foreground">
                {nomComplet(seance.assignation.demande.client.user)} · {matieresDemande(seance.assignation.demande)}
              </span>
              {seance.motifAnnulation && <span className="text-muted-foreground">Motif : {seance.motifAnnulation}</span>}
            </div>
            <SeanceBadge seance={seance} />
          </div>
        )}
      />
    </div>
  );
}
