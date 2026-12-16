"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UsersIcon } from "lucide-react";
import { STATUT_COMPTE } from "@/lib/labels";
import { formatDate, nomComplet } from "@/lib/format";
import { urlAvec } from "@/lib/url";
import { useAdminClients } from "@/hooks/use-admin";
import { Pager } from "@/components/pager";
import { Recherche } from "@/components/recherche";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const BASE = "/admin/clients";

export function ClientsTable() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const query = useAdminClients({ q: q || undefined, page, limit: 20 });

  return (
    <div className="grid gap-4">
      <Recherche valeur={q} onChange={(valeur) => router.replace(urlAvec(BASE, searchParams, { q: valeur }), { scroll: false })} placeholder="Nom, email, téléphone" />
      {query.isPending ? (
        <ListSkeleton count={5} className="h-12" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.data.data.length === 0 ? (
        <EmptyState icon={UsersIcon} title={q ? "Aucun client ne correspond" : "Aucun client inscrit pour l'instant"} />
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Inscrit le</TableHead>
                  <TableHead>État</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.data.map((client) => {
                  const href = `${BASE}/${client.id}`;
                  return (
                    <TableRow key={client.id} className="cursor-pointer" onClick={() => router.push(href)}>
                      <TableCell>
                        <Link href={href} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                          {nomComplet(client)}
                        </Link>
                        <div className="text-xs text-muted-foreground">{client.telephone}</div>
                      </TableCell>
                      <TableCell className="max-w-56 truncate">{client.email}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(client.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <StatutBadge value={STATUT_COMPTE[client.statut]} />
                          {!client.emailVerifieLe && (
                            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                              Email non confirmé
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
