"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ClipboardListIcon } from "lucide-react";
import { STATUT_DEMANDE } from "@/lib/labels";
import { matieresDemande } from "@/lib/demande";
import { formatDate, formatMontant, nomComplet } from "@/lib/format";
import type { StatutDemande } from "@/lib/types";
import { useAdminDemandes } from "@/hooks/use-admin";
import { useReferentiels } from "@/hooks/use-referentiels";
import { Pager } from "@/components/pager";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const LIMIT = 20;
const TOUTES = "TOUTES";
const ONGLETS: { value: StatutDemande | typeof TOUTES; label: string }[] = [
  ...(Object.keys(STATUT_DEMANDE) as StatutDemande[]).map((statut) => ({
    value: statut,
    label: STATUT_DEMANDE[statut].label,
  })),
  { value: TOUTES, label: "Toutes" },
];

export function DemandesTable() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const brut = searchParams.get("statut");
  // En attente par défaut : ce sont les demandes à traiter.
  const statut: StatutDemande | undefined =
    brut === TOUTES ? undefined : brut && brut in STATUT_DEMANDE ? (brut as StatutDemande) : "EN_ATTENTE";
  const villeId = Number(searchParams.get("villeId")) || undefined;
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const referentiels = useReferentiels();
  const query = useAdminDemandes({ statut, villeId, page, limit: LIMIT });

  const hrefFor = (params: { statut?: string; villeId?: number; page?: number }) => {
    const search = new URLSearchParams();
    const s = params.statut ?? (statut ?? TOUTES);
    if (s !== "EN_ATTENTE") search.set("statut", s);
    const v = "villeId" in params ? params.villeId : villeId;
    if (v) search.set("villeId", String(v));
    if (params.page && params.page > 1) search.set("page", String(params.page));
    const qs = search.toString();
    return `/admin/demandes${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={statut ?? TOUTES}
          onValueChange={(value) => router.replace(hrefFor({ statut: value }), { scroll: false })}
        >
          <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
            <TabsList>
              {ONGLETS.map((onglet) => (
                <TabsTrigger key={onglet.value} value={onglet.value} className="px-3">
                  {onglet.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>
        <NativeSelect
          aria-label="Filtrer par ville"
          value={villeId ?? ""}
          onChange={(event) =>
            router.replace(hrefFor({ villeId: Number(event.target.value) || undefined }), { scroll: false })
          }
        >
          <NativeSelectOption value="">Toutes les villes</NativeSelectOption>
          {referentiels.data?.villes.map((ville) => (
            <NativeSelectOption key={ville.id} value={ville.id}>
              {ville.nom}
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
          icon={ClipboardListIcon}
          title={statut ? `Aucune demande « ${STATUT_DEMANDE[statut].label} »` : "Aucune demande"}
          description={villeId ? "Essayez une autre ville ou un autre onglet." : "Essayez un autre onglet."}
        />
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Ville</TableHead>
                  <TableHead>Niveau</TableHead>
                  <TableHead>Matières</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.data.map((demande) => {
                  const href = `/admin/demandes/${demande.id}`;
                  return (
                    <TableRow key={demande.id} className="cursor-pointer" onClick={() => router.push(href)}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(demande.createdAt)}
                      </TableCell>
                      <TableCell>
                        {/* Le lien garde la ligne accessible au clavier et ouvrable dans un onglet. */}
                        <Link href={href} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                          {nomComplet(demande.client.user)}
                        </Link>
                        <div className="text-xs text-muted-foreground">{demande.client.user.telephone}</div>
                      </TableCell>
                      <TableCell>{demande.ville.nom}</TableCell>
                      <TableCell>{demande.niveau.libelle}</TableCell>
                      <TableCell className="max-w-56 truncate">{matieresDemande(demande)}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {demande.budget != null ? formatMontant(demande.budget, demande.devise) : "-"}
                      </TableCell>
                      <TableCell>
                        <StatutBadge value={STATUT_DEMANDE[demande.statut]} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pager
            page={query.data.page}
            total={query.data.total}
            limit={query.data.limit}
            hrefFor={(p) => hrefFor({ page: p })}
          />
        </>
      )}
    </div>
  );
}
