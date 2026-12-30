"use client";

import { Communes } from "@/components/communes";

import { useState } from "react";
import { CheckIcon, Loader2Icon, PencilIcon, PlusIcon, XIcon } from "lucide-react";
import type { Niveau, Specialite, Ville } from "@/lib/types";
import { useAdminReferentiel, useEnregistrerReferentiel, type TypeReferentiel } from "@/hooks/use-admin";
import { ErrorState, ListSkeleton } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Element = Ville | Specialite | Niveau;

const ONGLETS: { type: TypeReferentiel; label: string; champ: "nom" | "libelle"; ajout: string }[] = [
  { type: "villes", label: "Villes", champ: "nom", ajout: "Nouvelle ville" },
  { type: "specialites", label: "Matières", champ: "libelle", ajout: "Nouvelle matière" },
  { type: "niveaux", label: "Niveaux", champ: "libelle", ajout: "Nouveau niveau" },
];

const libelle = (element: Element) => ("nom" in element ? element.nom : element.libelle);

function Ligne({ type, champ, element }: { type: TypeReferentiel; champ: "nom" | "libelle"; element: Element }) {
  const enregistrer = useEnregistrerReferentiel(type);
  const [edition, setEdition] = useState<{ texte: string; ordre: string } | null>(null);
  const estNiveau = "ordre" in element;

  return (
    <TableRow>
      <TableCell>
        {edition ? (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              enregistrer.mutate(
                { id: element.id, [champ]: edition.texte.trim(), ...(estNiveau && { ordre: Number(edition.ordre) }) },
                { onSuccess: () => setEdition(null) },
              );
            }}
          >
            <Input autoFocus aria-label="Nom" value={edition.texte} onChange={(e) => setEdition({ ...edition, texte: e.target.value })} className="w-56" />
            {estNiveau && (
              <Input aria-label="Ordre" inputMode="numeric" value={edition.ordre} onChange={(e) => setEdition({ ...edition, ordre: e.target.value.replace(/\D/g, "") })} className="w-20" />
            )}
            <Button type="submit" size="icon" aria-label="Enregistrer" disabled={!edition.texte.trim() || enregistrer.isPending}>
              {enregistrer.isPending ? <Loader2Icon className="animate-spin" /> : <CheckIcon />}
            </Button>
            <Button type="button" size="icon" variant="ghost" aria-label="Annuler" onClick={() => setEdition(null)}>
              <XIcon />
            </Button>
          </form>
        ) : (
          <span className={element.estActive ? "font-medium" : "text-muted-foreground line-through"}>{libelle(element)}</span>
        )}
      </TableCell>
      {estNiveau && <TableCell className="text-muted-foreground">{!edition && element.ordre}</TableCell>}
      <TableCell>
        {element.estActive ? (
          <Badge variant="outline" className="border-green-200 bg-green-50 text-green-700">
            Active
          </Badge>
        ) : (
          <Badge variant="outline">Désactivée</Badge>
        )}
      </TableCell>
      <TableCell className="text-right whitespace-nowrap">
        {!edition && type !== "villes" && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setEdition({ texte: libelle(element), ordre: estNiveau ? String(element.ordre) : "" })}
          >
            <PencilIcon />
            Renommer
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          disabled={enregistrer.isPending}
          onClick={() => enregistrer.mutate({ id: element.id, estActive: !element.estActive })}
        >
          {element.estActive ? "Désactiver" : "Réactiver"}
        </Button>
      </TableCell>
    </TableRow>
  );
}

function Onglet({ type, champ, ajout }: { type: TypeReferentiel; champ: "nom" | "libelle"; ajout: string }) {
  const query = useAdminReferentiel(type);
  const enregistrer = useEnregistrerReferentiel(type);
  const [texte, setTexte] = useState("");
  const [ordre, setOrdre] = useState("");
  const estNiveaux = type === "niveaux";

  if (query.isPending) return <ListSkeleton count={4} className="h-12" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  const elements = [...(query.data as Element[])];
  // Ordre suggéré pour un nouveau niveau : après le dernier.
  const ordreSuivant = estNiveaux ? Math.max(0, ...elements.map((e) => ("ordre" in e ? e.ordre : 0))) + 10 : 0;

  return (
    <div className="grid gap-4">
      {type === "villes" ? (
        <div className="max-w-md">
          <p className="mb-2 text-sm text-muted-foreground">Sélectionnez une commune pour l’ajouter au référentiel.</p>
          <Communes value={[]} options={[]} onChange={() => void query.refetch()} />
        </div>
      ) : <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          enregistrer.mutate(
            { [champ]: texte.trim(), ...(estNiveaux && { ordre: Number(ordre || ordreSuivant) }) },
            {
              onSuccess: () => {
                setTexte("");
                setOrdre("");
              },
            },
          );
        }}
      >
        <Input aria-label={ajout} placeholder={ajout} value={texte} onChange={(e) => setTexte(e.target.value)} className="w-64" />
        {estNiveaux && (
          <Input
            aria-label="Ordre"
            inputMode="numeric"
            placeholder={`Ordre (${ordreSuivant})`}
            value={ordre}
            onChange={(e) => setOrdre(e.target.value.replace(/\D/g, ""))}
            className="w-32"
          />
        )}
        <Button type="submit" disabled={!texte.trim() || enregistrer.isPending}>
          {enregistrer.isPending ? <Loader2Icon className="animate-spin" /> : <PlusIcon />}
          Ajouter
        </Button>
      </form>}
      {estNiveaux && <p className="text-xs text-muted-foreground">L&apos;ordre sert à trier les niveaux, du plus petit au plus grand.</p>}
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              {estNiveaux && <TableHead>Ordre</TableHead>}
              <TableHead>État</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {elements.map((element) => (
              <Ligne key={element.id} type={type} champ={champ} element={element} />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function Referentiels() {
  return (
    <Tabs defaultValue="villes">
      <TabsList>
        {ONGLETS.map((o) => (
          <TabsTrigger key={o.type} value={o.type}>
            {o.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {ONGLETS.map((o) => (
        <TabsContent key={o.type} value={o.type} className="mt-4">
          <Onglet type={o.type} champ={o.champ} ajout={o.ajout} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
