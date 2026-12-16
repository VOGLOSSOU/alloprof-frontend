"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeftIcon, MailIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { matieresDemande } from "@/lib/demande";
import { STATUT_COMPTE, STATUT_DEMANDE } from "@/lib/labels";
import { formatDate, formatDateHeure, nomComplet, waLink } from "@/lib/format";
import { useAdminClient, useChangerStatutCompte } from "@/hooks/use-admin";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ClientFiche() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const query = useAdminClient(id);
  const statut = useChangerStatutCompte();

  if (!Number.isInteger(id) || id <= 0 || (query.error instanceof ApiError && query.error.status === 404)) {
    return <EmptyState title="Client introuvable" />;
  }
  if (query.isPending) return <ListSkeleton count={2} className="h-40" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const client = query.data;
  const suspendu = client.statut === "SUSPENDU";
  const demandes = client.client.demandes ?? [];

  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <Button asChild variant="ghost" className="-ml-2.5 mb-2 justify-self-start">
          <Link href="/admin/clients">
            <ArrowLeftIcon />
            Clients
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{nomComplet(client)}</h1>
          <StatutBadge value={STATUT_COMPTE[client.statut]} />
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Coordonnées</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <InfoList
              lignes={[
                { label: "Email", valeur: client.email },
                { label: "Email confirmé", valeur: client.emailVerifieLe ? `Oui, le ${formatDateHeure(client.emailVerifieLe)}` : "Non" },
                { label: "Téléphone", valeur: client.telephone },
                { label: "Adresse", valeur: client.client.adresse || "Non renseignée" },
                { label: "Inscrit le", valeur: formatDate(client.createdAt, "d MMMM yyyy") },
              ]}
            />
            <div className="grid grid-cols-3 gap-2">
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
              <Button asChild variant="outline" size="sm">
                <a href={`mailto:${client.email}`}>
                  <MailIcon />
                  Email
                </a>
              </Button>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant={suspendu ? "outline" : "destructive"} className="justify-self-start">
                  {suspendu ? "Réactiver le compte" : "Suspendre le compte"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{suspendu ? "Réactiver ce compte ?" : "Suspendre ce compte ?"}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {suspendu ? `${nomComplet(client)} pourra de nouveau se connecter.` : `${nomComplet(client)} ne pourra plus se connecter, immédiatement.`}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction
                    variant={suspendu ? "default" : "destructive"}
                    onClick={() => statut.mutate({ id: client.id, statut: suspendu ? "ACTIF" : "SUSPENDU" })}
                  >
                    {suspendu ? "Réactiver" : "Suspendre"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Demandes ({demandes.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {demandes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ce client n&apos;a encore envoyé aucune demande.</p>
            ) : (
              <ul className="grid gap-2">
                {demandes.map((demande) => (
                  <li key={demande.id}>
                    <Link href={`/admin/demandes/${demande.id}`} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm hover:bg-muted/50">
                      <span>
                        <span className="font-medium">{matieresDemande(demande)}</span>
                        <span className="block text-muted-foreground">
                          {demande.niveau.libelle} · {demande.ville.nom} · le {formatDate(demande.createdAt)}
                        </span>
                      </span>
                      <StatutBadge value={STATUT_DEMANDE[demande.statut]} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
