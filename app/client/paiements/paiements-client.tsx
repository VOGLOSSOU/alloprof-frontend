"use client";

import { useSearchParams } from "next/navigation";
import { nomComplet } from "@/lib/format";
import { useClientPaiements } from "@/hooks/use-espace";
import { PaiementsListe } from "@/components/paiements-liste";
import { ErrorState, ListSkeleton } from "@/components/states";

export function PaiementsClient() {
  const page = Math.max(1, Number(useSearchParams().get("page")) || 1);
  const query = useClientPaiements(page);

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  return (
    <PaiementsListe
      page={query.data}
      vide="Ils apparaîtront ici dès que nous enregistrerons votre premier règlement."
      hrefFor={(p) => `/client/paiements${p > 1 ? `?page=${p}` : ""}`}
      detail={(paiement) => {
        const prof = query.data.data.find((p) => p.id === paiement.id)?.assignation?.professeur?.user;
        return prof ? `Cours avec ${nomComplet(prof)}` : null;
      }}
    />
  );
}
