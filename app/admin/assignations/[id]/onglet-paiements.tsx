"use client";

import { useState } from "react";
import { BadgeCheckIcon, CheckIcon, Trash2Icon } from "lucide-react";
import { MODE_PAIEMENT, SENS_PAIEMENT, STATUT_PAIEMENT, UNITE_TARIF } from "@/lib/labels";
import { formatDate, formatMontant } from "@/lib/format";
import type { MontantsRecap } from "@/lib/types";
import { useAdminPaiements, useModifierPaiement, useRecap, useSupprimerPaiement } from "@/hooks/use-admin";
import { libellePeriode, NavigationMois, periodeCourante } from "@/components/calendrier-mois";
import { PaiementDialog, type PaiementPrerempli } from "@/components/admin/paiement-dialog";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function CarteMontants({ devise, titre, montants, action }: { devise: string | null; titre: string; montants: MontantsRecap; action: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{titre}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt className="text-muted-foreground">Dû</dt>
          <dd className="text-right font-medium">{formatMontant(montants.du, devise)}</dd>
          <dt className="text-muted-foreground">Payé</dt>
          <dd className="text-right font-medium text-green-700">{formatMontant(montants.paye, devise)}</dd>
          <dt className="text-muted-foreground">En attente</dt>
          <dd className="text-right font-medium">{formatMontant(montants.enAttente, devise)}</dd>
          <dt className="font-semibold">Reste</dt>
          <dd className={`text-right font-semibold ${montants.reste > 0 ? "text-destructive" : ""}`}>{formatMontant(montants.reste, devise)}</dd>
        </dl>
        {action}
      </CardContent>
    </Card>
  );
}

function ListePaiements({ assignationId }: { assignationId: number }) {
  const query = useAdminPaiements({ assignationId, limit: 100 });
  const modifier = useModifierPaiement();
  const supprimer = useSupprimerPaiement();

  if (query.isPending) return <ListSkeleton count={2} className="h-12" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (query.data.data.length === 0) return <EmptyState title="Aucun paiement enregistré pour cette assignation" />;

  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Période</TableHead>
            <TableHead>Sens</TableHead>
            <TableHead className="text-right">Montant</TableHead>
            <TableHead>Mode</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {query.data.data.map((paiement) => (
            <TableRow key={paiement.id}>
              <TableCell className="capitalize">{libellePeriode(paiement)}</TableCell>
              <TableCell>{SENS_PAIEMENT[paiement.sens]}</TableCell>
              <TableCell className="text-right whitespace-nowrap">{formatMontant(paiement.montant, paiement.devise)}</TableCell>
              <TableCell className="text-muted-foreground">
                {paiement.mode ? MODE_PAIEMENT[paiement.mode] : "-"}
                {paiement.reference && <div className="text-xs">Réf. {paiement.reference}</div>}
              </TableCell>
              <TableCell>
                <StatutBadge value={STATUT_PAIEMENT[paiement.statut]} />
                {paiement.datePaiement && <div className="text-xs text-muted-foreground">{formatDate(paiement.datePaiement)}</div>}
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                {paiement.statut === "EN_ATTENTE" && (
                  <Button size="sm" variant="outline" disabled={modifier.isPending} onClick={() => modifier.mutate({ id: paiement.id, statut: "PAYE" })}>
                    <CheckIcon />
                    Payé
                  </Button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost" aria-label="Supprimer le paiement">
                      <Trash2Icon />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Supprimer ce paiement ?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {formatMontant(paiement.montant, paiement.devise)}, {SENS_PAIEMENT[paiement.sens].toLowerCase()}, {libellePeriode(paiement)}. À utiliser pour corriger une erreur de saisie.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Garder</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={() => supprimer.mutate(paiement.id)}>
                        Supprimer
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function OngletPaiements({ assignationId }: { assignationId: number }) {
  const [periode, setPeriode] = useState(periodeCourante);
  const [saisie, setSaisie] = useState<PaiementPrerempli | null>(null);
  const recap = useRecap(assignationId, periode);

  return (
    <div className="grid gap-6">
      <div className="max-w-sm">
        <NavigationMois periode={periode} onChange={setPeriode} />
      </div>

      {recap.isPending ? (
        <ListSkeleton count={1} className="h-40" />
      ) : recap.isError ? (
        <ErrorState error={recap.error} onRetry={() => recap.refetch()} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>
              {recap.data.seances.effectuees} séance(s) effectuée(s) · {recap.data.seances.heuresEffectuees} h · {recap.data.seances.prevues} prévue(s) ·{" "}
              {recap.data.seances.manquees} manquée(s)
            </span>
            <span className="text-muted-foreground">Tarif {UNITE_TARIF[recap.data.uniteTarif]}</span>
            {recap.data.moisComplet && (
              <Badge className="bg-green-600 text-white">
                <BadgeCheckIcon />
                Mois complet : le professeur peut être payé
              </Badge>
            )}
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <CarteMontants
              devise={recap.data.devise}
              titre="Client"
              montants={recap.data.client}
              action={
                <Button onClick={() => setSaisie({ devise: recap.data.devise, sens: "CLIENT_VERS_ADMIN", periode, montant: Math.max(0, recap.data.client.reste) })}>
                  Enregistrer un paiement client
                </Button>
              }
            />
            <CarteMontants
              devise={recap.data.devise}
              titre="Professeur"
              montants={recap.data.prof}
              action={
                <Button variant="outline" onClick={() => setSaisie({ devise: recap.data.devise, sens: "ADMIN_VERS_PROF", periode, montant: Math.max(0, recap.data.prof.reste) })}>
                  Payer le professeur
                </Button>
              }
            />
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Marge du mois</CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-2xl font-semibold ${recap.data.marge < 0 ? "text-destructive" : ""}`}>{formatMontant(recap.data.marge, recap.data.devise)}</p>
                <p className="text-sm text-muted-foreground">Dû par le client moins dû au professeur.</p>
              </CardContent>
            </Card>
          </div>
          <PaiementDialog
            assignationId={assignationId}
            prerempli={saisie}
            avertissement={
              saisie?.sens === "ADMIN_VERS_PROF" && !recap.data.moisComplet
                ? "Seul un paiement en attente est possible. Le règlement nécessite un mois terminé sans séance encore prévue."
                : null
            }
            onClose={() => setSaisie(null)}
          />
        </>
      )}

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Tous les paiements de l&apos;assignation</h2>
        <ListePaiements assignationId={assignationId} />
      </section>
    </div>
  );
}
