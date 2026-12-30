"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { matieresDemande } from "@/lib/demande";
import { STATUT_ASSIGNATION } from "@/lib/labels";
import { nomComplet } from "@/lib/format";
import { useAdminAssignation } from "@/hooks/use-admin";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActionsStatut } from "./actions-statut";
import { OngletPaiements } from "./onglet-paiements";
import { OngletPlanning } from "./onglet-planning";
import { OngletSeances } from "./onglet-seances";

export function AssignationDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const query = useAdminAssignation(id);
  // ?onglet=seances : ouvert depuis la notification « séance bloquée ».
  const onglet = useSearchParams().get("onglet");
  const ongletInitial = onglet === "seances" || onglet === "paiements" ? onglet : "planning";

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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">Assignation n° {a.id}</h1>
              <StatutBadge value={STATUT_ASSIGNATION[a.statut]} />
            </div>
            <p className="text-sm text-muted-foreground">
              <Link href={`/admin/professeurs/${a.professeurId}`} className="hover:underline">
                {nomComplet(a.professeur.user)}
              </Link>{" "}
              chez{" "}
              <Link href={`/admin/clients/${a.demande.clientId}`} className="hover:underline">
                {nomComplet(a.demande.client.user)}
              </Link>{" "}
              · {matieresDemande(a.demande)}
            </p>
          </div>
          <ActionsStatut assignation={a} />
        </div>
      </div>

      <Tabs defaultValue={ongletInitial}>
        <TabsList>
          <TabsTrigger value="planning">Planning</TabsTrigger>
          <TabsTrigger value="seances">Séances</TabsTrigger>
          <TabsTrigger value="paiements">Récap et paiements</TabsTrigger>
        </TabsList>
        <TabsContent value="planning" className="mt-4">
          <OngletPlanning assignation={a} />
        </TabsContent>
        <TabsContent value="seances" className="mt-4">
          <OngletSeances assignationId={a.id} />
        </TabsContent>
        <TabsContent value="paiements" className="mt-4">
          <OngletPaiements assignationId={a.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
