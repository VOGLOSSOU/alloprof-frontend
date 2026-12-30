"use client";

import { BriefcaseIcon, MapPinIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import { matieresDemande, preferencesDemande } from "@/lib/demande";
import { STATUT_ASSIGNATION, TYPE_BENEFICIAIRE, UNITE_TARIF } from "@/lib/labels";
import { formatCreneau, formatDate, formatMontant, nomComplet, trierCreneaux, waLink } from "@/lib/format";
import type { Demande } from "@/lib/types";
import { useProfMissions } from "@/hooks/use-espace";
import { InfoList } from "@/components/info-list";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function MissionsProf() {
  const query = useProfMissions();

  if (query.isPending) return <ListSkeleton count={2} className="h-64" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (query.data.length === 0)
    return (
      <EmptyState
        icon={BriefcaseIcon}
        title="Aucune mission en cours"
        description="Quand l'équipe vous confiera un élève, la mission apparaîtra ici."
      />
    );

  return (
    <ul className="grid gap-4">
      {query.data.map((mission) => {
        const { demande } = mission;
        const client = demande.client;
        // Le prof ne reçoit pas la préférence de sexe : on retire cette ligne.
        const preferences = preferencesDemande(demande as Demande).filter((l) => l.label !== "Professeur souhaité");
        return (
          <li key={mission.id}>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{matieresDemande(demande)}</CardTitle>
                  <StatutBadge value={STATUT_ASSIGNATION[mission.statut]} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {demande.niveau.libelle} · {TYPE_BENEFICIAIRE[demande.typeBeneficiaire]}
                </p>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-1 rounded-lg bg-muted/50 p-3 text-sm">
                  <span className="font-semibold">{nomComplet(client.user)}</span>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <MapPinIcon className="size-3.5" />
                    {[client.adresse, demande.quartier, demande.ville.nom].filter(Boolean).join(", ")}
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button asChild variant="outline" size="sm" className="h-9">
                      <a href={`tel:${client.user.telephone}`}>
                        <PhoneIcon />
                        Appeler
                      </a>
                    </Button>
                    <Button asChild variant="outline" size="sm" className="h-9">
                      <a href={waLink(client.user.telephone, `Bonjour ${client.user.prenom}, `)} target="_blank" rel="noopener noreferrer">
                        <MessageCircleIcon />
                        WhatsApp
                      </a>
                    </Button>
                  </div>
                </div>
                <div className="grid gap-1 text-sm">
                  <span className="text-muted-foreground">Planning de la semaine</span>
                  <ul className="font-medium">
                    {trierCreneaux(mission.creneaux).map((creneau) => (
                      <li key={creneau.id}>{formatCreneau(creneau)}</li>
                    ))}
                  </ul>
                </div>
                <InfoList
                  lignes={[
                    { label: "Votre tarif", valeur: `${formatMontant(mission.tarifProf, mission.devise)} ${UNITE_TARIF[mission.uniteTarif]}` },
                    {
                      label: "Période",
                      valeur: `Depuis le ${formatDate(mission.dateDebut, "d MMMM yyyy")}${mission.dateFin ? `, jusqu'au ${formatDate(mission.dateFin, "d MMMM yyyy")}` : ""}`,
                    },
                    { label: "Besoin", valeur: demande.description },
                    { label: "Attentes", valeur: demande.caracteristiquesProf || "Aucune" },
                    ...preferences,
                  ]}
                />
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
