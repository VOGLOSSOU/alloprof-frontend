"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BanknoteIcon, CheckIcon } from "lucide-react";
import { MODE_PAIEMENT, SENS_PAIEMENT, STATUT_PAIEMENT } from "@/lib/labels";
import { formatDate, formatMontant, nomComplet } from "@/lib/format";
import { urlAvec } from "@/lib/url";
import type { SensPaiement, StatutPaiement } from "@/lib/types";
import { useAdminPaiements, useModifierPaiement } from "@/hooks/use-admin";
import { decalerPeriode, libellePeriode, periodeCourante } from "@/components/calendrier-mois";
import { Pager } from "@/components/pager";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const BASE = "/admin/paiements";
// Les 12 derniers mois et les 2 prochains, pour le filtre.
const PERIODES = Array.from({ length: 14 }, (_, i) => decalerPeriode(periodeCourante(), 2 - i));

export function PaiementsTable() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sens = (searchParams.get("sens") || undefined) as SensPaiement | undefined;
  const statut = (searchParams.get("statut") || undefined) as StatutPaiement | undefined;
  const periodeBrute = searchParams.get("periode") ?? "";
  const [annee, mois] = periodeBrute ? periodeBrute.split("-").map(Number) : [undefined, undefined];
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const query = useAdminPaiements({ sens, statut, annee, mois, page, limit: 20 });
  const modifier = useModifierPaiement();
  const filtrer = (patch: Record<string, string | undefined>) => router.replace(urlAvec(BASE, searchParams, patch), { scroll: false });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <NativeSelect aria-label="Sens" value={sens ?? ""} onChange={(e) => filtrer({ sens: e.target.value || undefined })}>
          <NativeSelectOption value="">Reçus et versés</NativeSelectOption>
          {(Object.keys(SENS_PAIEMENT) as SensPaiement[]).map((s) => (
            <NativeSelectOption key={s} value={s}>
              {SENS_PAIEMENT[s]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Statut" value={statut ?? ""} onChange={(e) => filtrer({ statut: e.target.value || undefined })}>
          <NativeSelectOption value="">Tous les statuts</NativeSelectOption>
          {(Object.keys(STATUT_PAIEMENT) as StatutPaiement[]).map((s) => (
            <NativeSelectOption key={s} value={s}>
              {STATUT_PAIEMENT[s].label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Mois" value={periodeBrute} onChange={(e) => filtrer({ periode: e.target.value || undefined })}>
          <NativeSelectOption value="">Tous les mois</NativeSelectOption>
          {PERIODES.map((p) => (
            <NativeSelectOption key={`${p.annee}-${p.mois}`} value={`${p.annee}-${p.mois}`}>
              {libellePeriode(p)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {query.isPending ? (
        <ListSkeleton count={5} className="h-12" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.data.data.length === 0 ? (
        <EmptyState icon={BanknoteIcon} title="Aucun paiement" description="Les paiements se saisissent depuis le détail d'une assignation." />
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Période</TableHead>
                  <TableHead>Sens</TableHead>
                  <TableHead>Personne</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.data.map((paiement) => {
                  const personne =
                    paiement.sens === "CLIENT_VERS_ADMIN" ? paiement.assignation.demande.client.user : paiement.assignation.professeur.user;
                  return (
                    <TableRow key={paiement.id}>
                      <TableCell className="capitalize">{libellePeriode(paiement)}</TableCell>
                      <TableCell>{SENS_PAIEMENT[paiement.sens]}</TableCell>
                      <TableCell>
                        {nomComplet(personne)}
                        <div className="text-xs">
                          <Link href={`/admin/assignations/${paiement.assignationId}`} className="text-muted-foreground hover:underline">
                            Assignation n° {paiement.assignationId}
                          </Link>
                        </div>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">{formatMontant(paiement.montant, paiement.devise)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {paiement.mode ? MODE_PAIEMENT[paiement.mode] : "-"}
                        {paiement.reference && <div className="text-xs">Réf. {paiement.reference}</div>}
                      </TableCell>
                      <TableCell>
                        <StatutBadge value={STATUT_PAIEMENT[paiement.statut]} />
                        {paiement.datePaiement && <div className="text-xs text-muted-foreground">{formatDate(paiement.datePaiement)}</div>}
                      </TableCell>
                      <TableCell className="text-right">
                        {paiement.statut === "EN_ATTENTE" && (
                          <Button size="sm" variant="outline" disabled={modifier.isPending} onClick={() => modifier.mutate({ id: paiement.id, statut: "PAYE" })}>
                            <CheckIcon />
                            Marquer payé
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pager page={query.data.page} total={query.data.total} limit={query.data.limit} hrefFor={(p) => urlAvec(BASE, searchParams, { page: p })} />
        </>
      )}
    </div>
  );
}
