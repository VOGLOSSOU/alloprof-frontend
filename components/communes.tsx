"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Referentiels, Ville } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

type Commune = { nom: string; code: string; departement: string; codesPostaux: string[] };
type Option = { value: number; label: string };

export function Communes({ options, value, onChange, multiple = false, id = "villeId" }: {
  options: Option[]; value: number[]; onChange: (ids: number[]) => void; multiple?: boolean; id?: string;
}) {
  const cache = useQueryClient();
  const [texte, setTexte] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timeout = setTimeout(() => setQ(texte.trim()), 220);
    return () => clearTimeout(timeout);
  }, [texte]);
  const ouvert = multiple || !value.length;
  const resultats = useQuery({
    queryKey: ["communes", q], enabled: ouvert, staleTime: 600000,
    queryFn: ({ signal }) => api.get<Commune[]>("/communes", { q }, signal),
  });
  const selection = useMutation({
    mutationFn: (code: string) => api.post<Ville>("/communes", { code }),
    onSuccess: (ville) => {
      cache.setQueryData<Referentiels>(["referentiels"], (r) =>
        r && !r.villes.some((v) => v.id === ville.id) ? { ...r, villes: [...r.villes, ville] } : r);
      onChange(multiple ? [...new Set([...value, ville.id])] : [ville.id]);
      setTexte("");
      setQ("");
    },
  });
  return (
    <div className="grid gap-2">
      <Label htmlFor={id + "-pays"}>Pays</Label>
      <NativeSelect id={id + "-pays"} className="w-full" defaultValue="FR">
        <NativeSelectOption value="FR">France</NativeSelectOption>
      </NativeSelect>
      <Label htmlFor={id} className="mt-2">{multiple ? "Villes desservies" : "Ville"}</Label>
      {value.map((v) => (
        <button key={v} type="button" disabled={selection.isPending} onClick={() => onChange(value.filter((n) => n !== v))}
          className="flex items-center justify-between gap-3 rounded-lg bg-primary/10 px-3 py-2 text-left text-sm font-medium text-primary">
          {options.find((o) => o.value === v)?.label ?? "Commune sélectionnée"}
          <span className="underline">{multiple ? "Retirer" : "Modifier"}</span>
        </button>
      ))}
      {ouvert && <>
        <Input id={id} type="search" autoComplete="off" value={texte} disabled={selection.isPending}
          onChange={(e) => { setTexte(e.target.value); selection.reset(); }}
          placeholder="Rechercher une ville ou un code postal" />
        <div role="group" aria-label="Communes françaises" className="max-h-52 overflow-y-auto overscroll-contain rounded-lg border divide-y">
          {resultats.isPending || q !== texte.trim() ? <p className="p-3 text-sm">Recherche…</p>
           : resultats.isError ? <button type="button" className="p-3" onClick={() => resultats.refetch()}>Réessayer la recherche</button>
           : !resultats.data.length ? <p className="p-3 text-sm">Aucune commune trouvée.</p>
           : resultats.data.map((c) => (
             <button key={c.code} type="button" disabled={selection.isPending} onClick={() => selection.mutate(c.code)}
               className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-muted focus-visible:bg-muted">
               <span>{c.nom} ({c.departement})</span>
               <span className="text-xs text-muted-foreground">{c.codesPostaux.find((cp) => cp.startsWith(q)) ?? c.codesPostaux[0]}</span>
             </button>
           ))}
        </div>
        {selection.error && <p role="alert" className="text-sm text-destructive">{selection.error.message}</p>}
      </>}
    </div>
  );
}
