"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import type { LucideIcon } from "lucide-react";
import { BellIcon, ClipboardListIcon, HandshakeIcon, SearchIcon, UserPlusIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useUser } from "@/lib/auth";
import type { Paginated, ProfesseurListe } from "@/lib/types";
import { useAdminAssignations, useAdminDemandes } from "@/hooks/use-admin";
import { useMarquerNotificationLue, useNotifications } from "@/hooks/use-espace";
import { lienNotification } from "@/components/layout/notifications-bell";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function Compteur({ href, label, valeur, icon: Icon, accent }: { href: string; label: string; valeur?: number; icon: LucideIcon; accent?: boolean }) {
  return (
    <Link href={href} className="rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        {label}
        <Icon className="size-4" />
      </div>
      {valeur === undefined ? (
        <Skeleton className="mt-2 h-8 w-12" />
      ) : (
        <div className={cn("mt-1 text-3xl font-semibold", accent && valeur > 0 && "text-primary")}>{valeur}</div>
      )}
    </Link>
  );
}

/** Profs qui n'ont pas encore activé leur compte (compte sur les 100 premiers). */
function useInvitationsEnAttente() {
  return useQuery({
    queryKey: ["admin", "professeurs", "invitations-en-attente"],
    queryFn: async ({ signal }) => {
      const page = await api.get<Paginated<ProfesseurListe>>("/admin/professeurs", { limit: 100 }, signal);
      return page.data.filter((p) => Number(p.user.compteActive) === 0).length;
    },
  });
}

function DernieresNotifications() {
  const user = useUser();
  const router = useRouter();
  const query = useNotifications({ limit: 10 });
  const marquer = useMarquerNotificationLue();

  if (query.isPending) return <ListSkeleton count={3} className="h-14" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (query.data.data.length === 0) return <EmptyState icon={BellIcon} title="Rien de nouveau" description="Les nouvelles demandes et les alertes apparaîtront ici." />;

  return (
    <ul className="grid gap-2">
      {query.data.data.map((n) => (
        <li key={n.id}>
          <button
            type="button"
            className="flex w-full items-start gap-3 rounded-lg border bg-card p-3 text-left text-sm hover:bg-muted/50"
            onClick={() => {
              if (!n.luLe) marquer.mutate(n.id);
              router.push(lienNotification(n, user.role));
            }}
          >
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.luLe ? "bg-transparent" : "bg-primary")} />
            <span className="grid flex-1 gap-0.5">
              <span className={cn(!n.luLe && "font-semibold")}>{n.titre}</span>
              {n.message && <span className="text-muted-foreground">{n.message}</span>}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">{formatDistanceToNow(parseISO(n.createdAt), { addSuffix: true, locale: fr })}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function TableauDeBord() {
  const user = useUser();
  const attente = useAdminDemandes({ statut: "EN_ATTENTE", limit: 1 });
  const recherche = useAdminDemandes({ statut: "EN_RECHERCHE", limit: 1 });
  const actives = useAdminAssignations({ statut: "ACTIVE", limit: 1 });
  const invitations = useInvitationsEnAttente();

  return (
    <div className="grid gap-6">
      <PageHeader title={`Bonjour ${user.prenom}`} description="Ce qui demande votre attention." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Compteur href="/admin/demandes" label="Demandes à traiter" valeur={attente.data?.total} icon={ClipboardListIcon} accent />
        <Compteur href="/admin/demandes?statut=EN_RECHERCHE" label="Recherches en cours" valeur={recherche.data?.total} icon={SearchIcon} />
        <Compteur href="/admin/assignations" label="Assignations en cours" valeur={actives.data?.total} icon={HandshakeIcon} />
        <Compteur href="/admin/professeurs" label="Invitations en attente" valeur={invitations.data} icon={UserPlusIcon} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Dernières notifications</CardTitle>
        </CardHeader>
        <CardContent>
          <DernieresNotifications />
        </CardContent>
      </Card>
    </div>
  );
}
