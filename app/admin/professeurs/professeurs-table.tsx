"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpenIcon } from "lucide-react";
import { DISPONIBILITE, SEXE, STATUT_COMPTE } from "@/lib/labels";
import { nomComplet } from "@/lib/format";
import { urlAvec } from "@/lib/url";
import type { Disponibilite, Sexe } from "@/lib/types";
import { useAdminProfesseurs } from "@/hooks/use-admin";
import { useReferentiels } from "@/hooks/use-referentiels";
import { Pager } from "@/components/pager";
import { Recherche } from "@/components/recherche";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const BASE = "/admin/professeurs";

export function ProfesseursTable() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const lire = (cle: string) => searchParams.get(cle) ?? "";
  const nombre = (cle: string) => Number(searchParams.get(cle)) || undefined;
  const filtres = {
    q: lire("q") || undefined,
    disponibilite: (lire("disponibilite") || undefined) as Disponibilite | undefined,
    sexe: (lire("sexe") || undefined) as Sexe | undefined,
    villeId: nombre("villeId"),
    specialiteId: nombre("specialiteId"),
    niveauId: nombre("niveauId"),
    page: Math.max(1, nombre("page") ?? 1),
    limit: 20,
  };
  const referentiels = useReferentiels();
  const query = useAdminProfesseurs(filtres);
  const filtrer = (patch: Record<string, string | number | undefined>) =>
    router.replace(urlAvec(BASE, searchParams, patch), { scroll: false });

  const select = (cle: string, label: string, options: { value: string | number; label: string }[]) => (
    <NativeSelect aria-label={label} value={lire(cle)} onChange={(e) => filtrer({ [cle]: e.target.value || undefined })}>
      <NativeSelectOption value="">{label}</NativeSelectOption>
      {options.map((o) => (
        <NativeSelectOption key={o.value} value={o.value}>
          {o.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <Recherche valeur={lire("q")} onChange={(q) => filtrer({ q })} placeholder="Nom, email, téléphone" />
        {select("villeId", "Toutes les villes", (referentiels.data?.villes ?? []).map((v) => ({ value: v.id, label: v.nom })))}
        {select("specialiteId", "Toutes les matières", (referentiels.data?.specialites ?? []).map((s) => ({ value: s.id, label: s.libelle })))}
        {select("niveauId", "Tous les niveaux", (referentiels.data?.niveaux ?? []).map((n) => ({ value: n.id, label: n.libelle })))}
        {select("sexe", "Homme ou femme", (Object.keys(SEXE) as Sexe[]).map((s) => ({ value: s, label: SEXE[s] })))}
        {select("disponibilite", "Toute disponibilité", (Object.keys(DISPONIBILITE) as Disponibilite[]).map((d) => ({ value: d, label: DISPONIBILITE[d].label })))}
      </div>

      {query.isPending ? (
        <ListSkeleton count={5} className="h-12" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.data.data.length === 0 ? (
        <EmptyState icon={BookOpenIcon} title="Aucun professeur" description="Modifiez les filtres ou ajoutez un professeur." />
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Professeur</TableHead>
                  <TableHead>Matières</TableHead>
                  <TableHead>Villes</TableHead>
                  <TableHead>Niveaux</TableHead>
                  <TableHead>État</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.data.map((prof) => {
                  const href = `${BASE}/${prof.userId}`;
                  return (
                    <TableRow key={prof.userId} className="cursor-pointer" onClick={() => router.push(href)}>
                      <TableCell>
                        <Link href={href} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                          {nomComplet(prof.user)}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {prof.user.telephone}
                          {prof.sexe ? ` · ${SEXE[prof.sexe]}` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-48 truncate">{prof.specialites.map((s) => s.libelle).join(", ")}</TableCell>
                      <TableCell className="max-w-40 truncate">{prof.villes.map((v) => v.nom).join(", ")}</TableCell>
                      <TableCell className="max-w-40 truncate">
                        {[...prof.niveaux].sort((a, b) => a.ordre - b.ordre).map((n) => n.libelle).join(", ")}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <StatutBadge value={DISPONIBILITE[prof.disponibilite]} />
                          {prof.user.statut === "SUSPENDU" && <StatutBadge value={STATUT_COMPTE.SUSPENDU} />}
                          {Number(prof.user.compteActive) === 0 && (
                            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                              Invitation en attente
                            </Badge>
                          )}
                        </div>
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
