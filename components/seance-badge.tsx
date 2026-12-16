import { MAX_TENTATIVES, SEANCE_BLOQUEE, STATUT_SEANCE } from "@/lib/labels";
import type { Seance } from "@/lib/types";
import { StatutBadge } from "@/components/statut-badge";

/** Statut d'une séance, avec « Bloquée » en plus après 5 codes faux. */
export function SeanceBadge({ seance }: { seance: Pick<Seance, "statut" | "tentativesEchouees"> }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      <StatutBadge value={STATUT_SEANCE[seance.statut]} />
      {seance.statut === "PREVUE" && seance.tentativesEchouees >= MAX_TENTATIVES && <StatutBadge value={SEANCE_BLOQUEE} />}
    </span>
  );
}
