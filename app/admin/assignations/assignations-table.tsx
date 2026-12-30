"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { HandshakeIcon } from "lucide-react";
import { matieresDemande } from "@/lib/demande";
import { STATUT_ASSIGNATION, UNITE_TARIF } from "@/lib/labels";
import { formatDate, formatMontant, nomComplet } from "@/lib/format";
import { urlAvec } from "@/lib/url";
import type { StatutAssignation } from "@/lib/types";
import { useAdminAssignations, useAdminProfesseurs } from "@/hooks/use-admin";
import { Pager } from "@/components/pager";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TOUTES = "TOUTES";
const BASE = "/admin/assignations";

export function AssignationsTable() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const brut = searchParams.get("statut");
  // En cours par défaut.
  const statut: StatutAssignation | undefined =
    brut === TOUTES ? undefined : brut && brut in STATUT_ASSIGNATION ? (brut as StatutAssignation) : "ACTIVE";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const professeurId = Number(searchParams.get("professeurId")) || undefined;
  const query = useAdminAssignations({ statut, professeurId, page, limit: 20 });
  // Filtre par prof : liste triée par nom (100 maximum, l'API ne va pas au-delà par page).
  const profs = useAdminProfesseurs({ limit: 100 });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={statut ?? TOUTES}
          onValueChange={(value) => router.replace(urlAvec(BASE, searchParams, { statut: value === "ACTIVE" ? null : value }), { scroll: false })}
        >
          <TabsList>
            {(Object.keys(STATUT_ASSIGNATION) as StatutAssignation[]).map((s) => (
              <TabsTrigger key={s} value={s}>
                {STATUT_ASSIGNATION[s].label}
              </TabsTrigger>
            ))}
            <TabsTrigger value={TOUTES}>Toutes</TabsTrigger>
          </TabsList>
        </Tabs>
        <NativeSelect
          aria-label="Filtrer par professeur"
          value={professeurId ?? ""}
          onChange={(event) =>
            router.replace(urlAvec(BASE, searchParams, { professeurId: event.target.value || null }), { scroll: false })
          }
        >
          <NativeSelectOption value="">Tous les professeurs</NativeSelectOption>
          {profs.data?.data.map((prof) => (
            <NativeSelectOption key={prof.userId} value={prof.userId}>
              {nomComplet(prof.user)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {query.isPending ? (
        <ListSkeleton count={5} className="h-12" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.data.data.length === 0 ? (
        <EmptyState
          icon={HandshakeIcon}
          title="Aucune assignation ici"
          description="Une assignation se crée depuis une demande, en choisissant un professeur compatible."
        />
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>N°</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Professeur</TableHead>
                  <TableHead>Matières</TableHead>
                  <TableHead>Période</TableHead>
                  <TableHead className="text-right">Tarifs client / prof</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.data.map((a) => {
                  const href = `${BASE}/${a.id}`;
                  return (
                    <TableRow key={a.id} className="cursor-pointer" onClick={() => router.push(href)}>
                      <TableCell>
                        <Link href={href} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                          {a.id}
                        </Link>
                      </TableCell>
                      <TableCell>{nomComplet(a.demande.client.user)}</TableCell>
                      <TableCell>{nomComplet(a.professeur.user)}</TableCell>
                      <TableCell className="max-w-48 truncate">{matieresDemande(a.demande)}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(a.dateDebut)}
                        {a.dateFin ? ` → ${formatDate(a.dateFin)}` : ""}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {formatMontant(a.tarifClient, a.devise)} / {formatMontant(a.tarifProf, a.devise)}
                        <div className="text-xs text-muted-foreground">{UNITE_TARIF[a.uniteTarif]}</div>
                      </TableCell>
                      <TableCell>
                        <StatutBadge value={STATUT_ASSIGNATION[a.statut]} />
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
