"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const filtres: Record<string, [string, string, string]> = {
  "/admin/demandes": ["EN_ATTENTE", "demandes en attente", "bg-red-600"],
  "/client/demandes": ["EN_ATTENTE", "demandes en attente", "bg-red-600"],
  "/admin/assignations": ["ACTIVE", "assignations actives", "bg-emerald-700"],
  "/admin/paiements": ["EN_ATTENTE", "paiements en attente", "bg-amber-700"],
};

export function NavCount({ href }: { href: string }) {
  const [statut, label, couleur] = filtres[href] ?? [];
  const { data } = useQuery({
    queryKey: [...href.slice(1).split("/"), "compteur", statut],
    queryFn: ({ signal }) => api.get<{ total: number }>(href, { statut, limit: 1 }, signal),
    enabled: Boolean(statut), refetchInterval: 60000,
  });
  if (!data?.total) return null;
  return <span aria-label={data.total + " " + label} title={data.total + " " + label}
    className={`inline-flex min-w-5 justify-center rounded-full px-1.5 text-[11px] font-semibold leading-5 text-white ${couleur}`}>
    {data.total > 99 ? "99+" : data.total}
  </span>;
}
