"use client";

import { BanknoteIcon } from "lucide-react";
import { MODE_PAIEMENT, STATUT_PAIEMENT } from "@/lib/labels";
import { formatDate, formatMontant } from "@/lib/format";
import type { Paiement, Paginated } from "@/lib/types";
import { libellePeriode } from "@/components/calendrier-mois";
import { Pager } from "@/components/pager";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState } from "@/components/states";

/** Liste des paiements d'un client ou d'un prof (cartes, mobile). */
export function PaiementsListe({
  page,
  vide,
  hrefFor,
  detail,
}: {
  page: Paginated<Paiement>;
  vide: string;
  hrefFor: (page: number) => string;
  detail?: (paiement: Paiement) => string | null;
}) {
  if (page.data.length === 0) return <EmptyState icon={BanknoteIcon} title="Aucun paiement pour l'instant" description={vide} />;

  return (
    <>
      <ul className="grid gap-3">
        {page.data.map((paiement) => (
          <li key={paiement.id} className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4">
            <div className="grid gap-0.5 text-sm">
              <span className="text-lg font-semibold">{formatMontant(paiement.montant, paiement.devise)}</span>
              <span className="capitalize">{libellePeriode(paiement)}</span>
              <span className="text-muted-foreground">
                {[
                  paiement.mode ? MODE_PAIEMENT[paiement.mode] : null,
                  paiement.reference ? `Réf. ${paiement.reference}` : null,
                  paiement.datePaiement ? `Payé le ${formatDate(paiement.datePaiement)}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {detail?.(paiement) && <span className="text-muted-foreground">{detail(paiement)}</span>}
            </div>
            <StatutBadge value={STATUT_PAIEMENT[paiement.statut]} />
          </li>
        ))}
      </ul>
      <Pager page={page.page} total={page.total} limit={page.limit} hrefFor={hrefFor} />
    </>
  );
}
