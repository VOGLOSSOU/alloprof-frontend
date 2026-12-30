"use client";

import { useState } from "react";
import { BanIcon, CheckIcon, Loader2Icon, RotateCcwIcon, UnlockIcon } from "lucide-react";
import { MAX_TENTATIVES } from "@/lib/labels";
import { formatDateHeure, formatHeure } from "@/lib/format";
import type { SeanceAdmin, StatutSeance } from "@/lib/types";
import { useAdminSeances, useCorrigerSeance } from "@/hooks/use-admin";
import { CalendrierMois, periodeCourante, ResumeSeances } from "@/components/calendrier-mois";
import { SeanceBadge } from "@/components/seance-badge";
import { ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Correction manuelle d'une séance : litige, rattrapage, annulation, déblocage. */
function SeanceAdminCarte({ seance }: { seance: SeanceAdmin }) {
  const corriger = useCorrigerSeance();
  const [motif, setMotif] = useState<string | null>(null);
  const bloquee = seance.statut === "PREVUE" && seance.tentativesEchouees >= MAX_TENTATIVES;
  const changer = (statut: StatutSeance, extra?: { motifAnnulation?: string }) =>
    corriger.mutate({ id: seance.id, statut, ...extra }, { onSuccess: () => setMotif(null) });

  return (
    <div className="grid gap-3 rounded-xl border bg-card p-3 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <span className="font-medium">
            {formatHeure(seance.heureDebut)} - {formatHeure(seance.heureFin)}
          </span>
          {seance.dateValidation && <span className="text-muted-foreground">Validée le {formatDateHeure(seance.dateValidation)}</span>}
          {seance.tentativesEchouees > 0 && seance.statut === "PREVUE" && (
            <span className="text-muted-foreground">{seance.tentativesEchouees} code(s) faux</span>
          )}
          {seance.motifAnnulation && <span className="text-muted-foreground">Motif : {seance.motifAnnulation}</span>}
        </div>
        <SeanceBadge seance={seance} />
      </div>

      {motif !== null ? (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (motif.trim()) changer("ANNULEE", { motifAnnulation: motif.trim() });
          }}
        >
          <Input autoFocus aria-label="Motif de l'annulation" placeholder="Motif de l'annulation" value={motif} onChange={(e) => setMotif(e.target.value)} className="min-w-48 flex-1" />
          <Button type="submit" size="sm" variant="destructive" disabled={!motif.trim() || corriger.isPending}>
            {corriger.isPending && <Loader2Icon className="animate-spin" />}
            Annuler la séance
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setMotif(null)}>
            Retour
          </Button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {seance.statut !== "EFFECTUEE" && (
            <Button size="sm" variant="outline" disabled={corriger.isPending} onClick={() => changer("EFFECTUEE")}>
              <CheckIcon />
              Marquer effectuée
            </Button>
          )}
          {seance.statut !== "ANNULEE" && (
            <Button size="sm" variant="outline" disabled={corriger.isPending} onClick={() => setMotif("")}>
              <BanIcon />
              Annuler
            </Button>
          )}
          {seance.statut !== "PREVUE" && (
            <Button size="sm" variant="outline" disabled={corriger.isPending} onClick={() => changer("PREVUE")}>
              <RotateCcwIcon />
              Remettre en prévue
            </Button>
          )}
          {bloquee && (
            <Button size="sm" disabled={corriger.isPending} onClick={() => corriger.mutate({ id: seance.id, debloquer: true })}>
              <UnlockIcon />
              Débloquer
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function OngletSeances({ assignationId }: { assignationId: number }) {
  const [periode, setPeriode] = useState(periodeCourante);
  const query = useAdminSeances({ ...periode, assignationId });

  if (query.isPending) return <ListSkeleton count={2} className="h-48" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  return (
    <div className="grid max-w-2xl gap-4">
      <ResumeSeances seances={query.data} />
      <CalendrierMois
        periode={periode}
        onPeriodeChange={setPeriode}
        seances={query.data}
        isFetching={query.isFetching}
        renderSeance={(seance) => <SeanceAdminCarte seance={seance} />}
      />
    </div>
  );
}
