"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  Loader2Icon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
  SearchIcon,
  UserPlusIcon,
  UserSearchIcon,
} from "lucide-react";
import { ApiError } from "@/lib/api";
import { infosDemande, matieresDemande, preferencesDemande } from "@/lib/demande";
import { STATUT_ASSIGNATION, STATUT_DEMANDE, TONE_CLASSES } from "@/lib/labels";
import { formatCreneau, formatDate, nomComplet, trierCreneaux, waLink } from "@/lib/format";
import type { DemandeAdminDetail, ProfesseurCompatible, StatutDemande } from "@/lib/types";
import { useAdminDemande, useModifierDemande, useProfesseursCompatibles } from "@/hooks/use-admin";
import { InfoList } from "@/components/info-list";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Lien vers la création de prof, pré-remplie avec la ville, le niveau, les matières et le sexe souhaité. */
function lienCreerProf(demande: DemandeAdminDetail) {
  const params = new URLSearchParams({
    demandeId: String(demande.id),
    villeIds: String(demande.villeId),
    niveauIds: String(demande.niveauId),
    specialiteIds: demande.specialites.map((s) => s.id).join(","),
  });
  if (demande.sexeProfSouhaite && demande.sexeProfSouhaite !== "INDIFFERENT") params.set("sexe", demande.sexeProfSouhaite);
  return `/admin/professeurs/nouveau?${params}`;
}

function ActionsStatut({ demande }: { demande: DemandeAdminDetail }) {
  const modifier = useModifierDemande(demande.id);
  const [refusOuvert, setRefusOuvert] = useState(false);
  const changer = (statut: "EN_ATTENTE" | "EN_RECHERCHE" | "REJETEE", onSuccess?: () => void) =>
    modifier.mutate({ statut }, { onSuccess });
  const enCours = modifier.isPending ? modifier.variables?.statut : undefined;

  // Une demande assignée ou annulée ne change plus de statut ici (l'API répond 409).
  if (demande.statut === "ASSIGNEE" || demande.statut === "ANNULEE") return null;

  return (
    <div className="flex flex-wrap gap-2">
      {demande.statut === "EN_ATTENTE" && (
        <Button onClick={() => changer("EN_RECHERCHE")} disabled={modifier.isPending}>
          {enCours === "EN_RECHERCHE" ? <Loader2Icon className="animate-spin" /> : <SearchIcon />}
          Passer en recherche
        </Button>
      )}
      {demande.statut === "REJETEE" && (
        <Button variant="outline" onClick={() => changer("EN_ATTENTE")} disabled={modifier.isPending}>
          {enCours === "EN_ATTENTE" && <Loader2Icon className="animate-spin" />}
          Rouvrir la demande
        </Button>
      )}
      {(demande.statut === "EN_ATTENTE" || demande.statut === "EN_RECHERCHE") && (
        <AlertDialog open={refusOuvert} onOpenChange={(value) => !modifier.isPending && setRefusOuvert(value)}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">Refuser</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Refuser cette demande ?</AlertDialogTitle>
              <AlertDialogDescription>
                Le client sera prévenu que sa demande est refusée. Vous pourrez la rouvrir plus tard.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={modifier.isPending}
                onClick={(event) => {
                  event.preventDefault();
                  changer("REJETEE", () => setRefusOuvert(false));
                }}
              >
                {enCours === "REJETEE" && <Loader2Icon className="animate-spin" />}
                Oui, refuser
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

function NoteInterne({ demande }: { demande: DemandeAdminDetail }) {
  const initiale = demande.noteAdmin ?? "";
  const [note, setNote] = useState(initiale);
  const modifier = useModifierDemande(demande.id);
  const modifiee = note.trim() !== initiale.trim();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Note interne</CardTitle>
        <CardDescription>Visible par l&apos;équipe uniquement, jamais par le client.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        <Label htmlFor="note-admin" className="sr-only">
          Note interne
        </Label>
        <Textarea
          id="note-admin"
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Ex : rappelé le 12/11, préfère un prof avec de l'expérience au collège"
        />
        <Button
          variant="outline"
          className="justify-self-start"
          disabled={!modifiee || modifier.isPending}
          onClick={() => modifier.mutate({ noteAdmin: note.trim() || null })}
        >
          {modifier.isPending && <Loader2Icon className="animate-spin" />}
          Enregistrer la note
        </Button>
      </CardContent>
    </Card>
  );
}

function BadgeSexe({ prof }: { prof: ProfesseurCompatible }) {
  if (prof.sexeCorrespond === null) return null;
  if (prof.sexeCorrespond)
    return (
      <Badge variant="outline" className={TONE_CLASSES.green}>
        <CheckIcon />
        Correspond
      </Badge>
    );
  return (
    <Badge asChild variant="outline" className={TONE_CLASSES.orange}>
      <Link href={`/admin/professeurs/${prof.userId}`}>Sexe non renseigné</Link>
    </Badge>
  );
}

function ProfesseursCompatibles({ demande }: { demande: DemandeAdminDetail }) {
  const query = useProfesseursCompatibles(demande.id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Professeurs compatibles</CardTitle>
        <CardDescription>
          Disponibles, dans la ville et au niveau demandés, avec au moins une des matières.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {query.isPending ? (
          <ListSkeleton count={2} className="h-28" />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : query.data.length === 0 ? (
          <EmptyState
            icon={UserSearchIcon}
            title="Aucun professeur compatible"
            description="Créez le professeur trouvé : le formulaire reprend la ville, le niveau et les matières de la demande."
            action={
              <Button asChild>
                <Link href={lienCreerProf(demande)}>
                  <UserPlusIcon />
                  Créer un professeur
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <ul className="grid gap-3">
              {query.data.map((prof) => (
                <li key={prof.userId} className="grid gap-3 rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="grid gap-0.5">
                      <p className="font-semibold">{nomComplet(prof.user)}</p>
                      <a href={`tel:${prof.user.telephone}`} className="text-sm text-muted-foreground hover:underline">
                        {prof.user.telephone}
                      </a>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {prof.couvreTout && (
                        <Badge variant="outline" className={TONE_CLASSES.green}>
                          Couvre tout
                        </Badge>
                      )}
                      <BadgeSexe prof={prof} />
                    </div>
                  </div>
                  <p className="text-sm">
                    <span className="text-muted-foreground">Matières couvertes : </span>
                    {prof.specialites.map((s) => s.libelle).join(", ")}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground">
                      {prof.assignationsActives === 0
                        ? "Aucune mission en cours"
                        : `${prof.assignationsActives} mission${prof.assignationsActives > 1 ? "s" : ""} en cours`}
                    </span>
                    <Button asChild size="sm">
                      <Link href={`/admin/assignations/nouvelle?demandeId=${demande.id}&professeurId=${prof.userId}`}>
                        Assigner
                        <ArrowRightIcon />
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <Button asChild variant="link" className="justify-self-start px-0">
              <Link href={lienCreerProf(demande)}>Aucun ne convient ? Créer un professeur</Link>
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function MissionEnCours({ assignation }: { assignation: DemandeAdminDetail["assignations"][number] }) {
  return (
    <Card className="border-green-200">
      <CardHeader>
        <CardTitle>Mission en cours</CardTitle>
        <CardDescription>Depuis le {formatDate(assignation.dateDebut, "d MMMM yyyy")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        <p className="text-base font-semibold">{nomComplet(assignation.professeur.user)}</p>
        <ul className="grid gap-0.5">
          {trierCreneaux(assignation.creneaux).map((creneau) => (
            <li key={creneau.id}>{formatCreneau(creneau)}</li>
          ))}
        </ul>
        <Button asChild variant="outline" className="justify-self-start">
          <Link href={`/admin/assignations/${assignation.id}`}>
            Voir l&apos;assignation
            <ArrowRightIcon />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

const FERMEES: StatutDemande[] = ["ANNULEE", "REJETEE"];

export function DemandeAdminDetailView() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const query = useAdminDemande(id);

  const retour = (
    <Button asChild variant="ghost" className="-ml-2.5 mb-2 justify-self-start">
      <Link href="/admin/demandes">
        <ArrowLeftIcon />
        Demandes
      </Link>
    </Button>
  );

  if (!Number.isInteger(id) || id <= 0 || (query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <div className="grid">
        {retour}
        <EmptyState title="Demande introuvable" />
      </div>
    );
  }
  if (query.isPending)
    return (
      <div className="grid">
        {retour}
        <ListSkeleton count={3} className="h-40" />
      </div>
    );
  if (query.isError)
    return (
      <div className="grid">
        {retour}
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </div>
    );

  const demande = query.data;
  const client = demande.client.user;
  const active = demande.assignations.find((a) => a.statut === "ACTIVE");

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        {retour}
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{matieresDemande(demande)}</h1>
          <StatutBadge value={STATUT_DEMANDE[demande.statut]} />
        </div>
        <p className="text-sm text-muted-foreground">
          Demande n° {demande.id}, envoyée le {formatDate(demande.createdAt, "d MMMM yyyy 'à' HH:mm")}
          {demande.admin && ` · traitée par ${nomComplet(demande.admin)}`}
        </p>
        <div className="mt-2">
          <ActionsStatut demande={demande} />
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Colonne gauche : la demande */}
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <p className="text-base font-semibold">{nomComplet(client)}</p>
              <div className="grid gap-1 text-muted-foreground">
                <span className="flex items-center gap-2">
                  <PhoneIcon className="size-4" aria-hidden="true" />
                  {client.telephone}
                </span>
                <span className="flex items-center gap-2 break-all">
                  <MailIcon className="size-4 shrink-0" aria-hidden="true" />
                  {client.email}
                </span>
                {demande.client.adresse && <span>{demande.client.adresse}</span>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={`tel:${client.telephone}`}>
                    <PhoneIcon />
                    Appeler
                  </a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href={waLink(client.telephone, `Bonjour ${client.prenom}, `)} target="_blank" rel="noopener noreferrer">
                    <MessageCircleIcon />
                    WhatsApp
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Demande</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoList lignes={infosDemande(demande)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Préférences</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoList lignes={preferencesDemande(demande)} />
            </CardContent>
          </Card>

          <NoteInterne key={demande.noteAdmin ?? ""} demande={demande} />

          {demande.assignations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Historique des assignations</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2">
                  {demande.assignations.map((assignation) => (
                    <li key={assignation.id}>
                      <Link
                        href={`/admin/assignations/${assignation.id}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm hover:bg-muted/50"
                      >
                        <span className="font-medium">{nomComplet(assignation.professeur.user)}</span>
                        <span className="flex items-center gap-2 text-muted-foreground">
                          {formatDate(assignation.dateDebut)}
                          {assignation.dateFin && ` au ${formatDate(assignation.dateFin)}`}
                          <StatutBadge value={STATUT_ASSIGNATION[assignation.statut]} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Colonne droite : trouver le professeur */}
        <div className={cn("grid gap-6 lg:sticky lg:top-20")}>
          {active ? (
            <MissionEnCours assignation={active} />
          ) : FERMEES.includes(demande.statut) ? (
            <EmptyState
              title={demande.statut === "ANNULEE" ? "Demande annulée par le client" : "Demande refusée"}
              description={
                demande.statut === "REJETEE"
                  ? "Rouvrez-la pour pouvoir lui assigner un professeur."
                  : "Elle ne peut plus être assignée."
              }
            />
          ) : (
            <ProfesseursCompatibles demande={demande} />
          )}
        </div>
      </div>
    </div>
  );
}
