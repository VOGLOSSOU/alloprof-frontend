"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { matieresDemande } from "@/lib/demande";
import { STATUT_ASSIGNATION, UNITE_TARIF } from "@/lib/labels";
import { formatCreneau, formatDate, formatMontant, nomComplet, trierCreneaux } from "@/lib/format";
import { useAdminAssignation } from "@/hooks/use-admin";
import { InfoList } from "@/components/info-list";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Version de l'étape 3 : lecture seule. Planning modifiable, séances, récap et paiements : étape 5.
export function AssignationDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const query = useAdminAssignation(id);

  if (!Number.isInteger(id) || id <= 0 || (query.error instanceof ApiError && query.error.status === 404)) {
    return <EmptyState title="Assignation introuvable" />;
  }
  if (query.isPending) return <ListSkeleton count={2} className="h-40" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const a = query.data;
  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <Button asChild variant="ghost" className="-ml-2.5 mb-2 justify-self-start">
          <Link href={`/admin/demandes/${a.demandeId}`}>
            <ArrowLeftIcon />
            Demande n° {a.demandeId}
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Assignation n° {a.id}</h1>
          <StatutBadge value={STATUT_ASSIGNATION[a.statut]} />
        </div>
        <p className="text-sm text-muted-foreground">
          {nomComplet(a.professeur.user)} chez {nomComplet(a.demande.client.user)} · {matieresDemande(a.demande)}
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mission</CardTitle>
          </CardHeader>
          <CardContent>
            <InfoList
              lignes={[
                { label: "Client", valeur: `${nomComplet(a.demande.client.user)} · ${a.demande.client.user.telephone}` },
                { label: "Professeur", valeur: `${nomComplet(a.professeur.user)} · ${a.professeur.user.telephone}` },
                {
                  label: "Période",
                  valeur: `Du ${formatDate(a.dateDebut, "d MMMM yyyy")}${a.dateFin ? ` au ${formatDate(a.dateFin, "d MMMM yyyy")}` : ", sans date de fin"}`,
                },
                { label: "Tarif client", valeur: `${formatMontant(a.tarifClient)} ${UNITE_TARIF[a.uniteTarif]}` },
                { label: "Tarif professeur", valeur: `${formatMontant(a.tarifProf)} ${UNITE_TARIF[a.uniteTarif]}` },
              ]}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Planning de la semaine</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-1 text-sm font-medium">
              {trierCreneaux(a.creneaux).map((creneau) => (
                <li key={creneau.id}>{formatCreneau(creneau)}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        La modification du planning, les séances, le récapitulatif et les paiements arrivent à l&apos;étape 5.
      </p>
    </div>
  );
}
