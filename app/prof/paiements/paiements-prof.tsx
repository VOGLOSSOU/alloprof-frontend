"use client";

import { useSearchParams } from "next/navigation";
import { useProfPaiements } from "@/hooks/use-espace";
import { PaiementsListe } from "@/components/paiements-liste";
import { ErrorState, ListSkeleton } from "@/components/states";

export function PaiementsProf() {
  const page = Math.max(1, Number(useSearchParams().get("page")) || 1);
  const query = useProfPaiements(page);

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  return (
    <PaiementsListe
      page={query.data}
      vide="Vos paiements apparaîtront ici une fois versés, à la fin de chaque mois de cours."
      hrefFor={(p) => `/prof/paiements${p > 1 ? `?page=${p}` : ""}`}
    />
  );
}
