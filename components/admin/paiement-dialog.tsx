"use client";

import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { MODE_PAIEMENT, SENS_PAIEMENT } from "@/lib/labels";
import type { ModePaiement, SensPaiement, StatutPaiement } from "@/lib/types";
import { useEnregistrerPaiement } from "@/hooks/use-admin";
import type { Periode } from "@/hooks/use-espace";
import { libellePeriode } from "@/components/calendrier-mois";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export interface PaiementPrerempli {
  devise: string | null;
  sens: SensPaiement;
  periode: Periode;
  montant: number;
}

/** Saisie d'un paiement (client vers admin, ou admin vers prof), pré-rempli avec le reste dû. */
export function PaiementDialog({
  assignationId,
  prerempli,
  avertissement,
  onClose,
}: {
  assignationId: number;
  prerempli: PaiementPrerempli | null;
  avertissement?: string | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={prerempli !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {prerempli && (
          <FormulairePaiement
            key={`${prerempli.sens}-${prerempli.periode.annee}-${prerempli.periode.mois}`}
            assignationId={assignationId}
            prerempli={prerempli}
            avertissement={avertissement}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function FormulairePaiement({
  assignationId,
  prerempli,
  avertissement,
  onClose,
}: {
  assignationId: number;
  prerempli: PaiementPrerempli;
  avertissement?: string | null;
  onClose: () => void;
}) {
  const enregistrer = useEnregistrerPaiement();
  const [montant, setMontant] = useState(prerempli.montant > 0 ? String(prerempli.montant) : "");
  const [statut, setStatut] = useState<StatutPaiement>(avertissement ? "EN_ATTENTE" : "PAYE");
  // Pas de mode imposé : les moyens de paiement dépendent du pays (à préciser par l'admin).
  const [mode, setMode] = useState<ModePaiement | "">("");
  const [reference, setReference] = useState("");
  const [commentaire, setCommentaire] = useState("");

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        enregistrer.mutate(
          {
            assignationId,
            sens: prerempli.sens,
            annee: prerempli.periode.annee,
            mois: prerempli.periode.mois,
            montant: Number(montant),
            statut,
            mode: mode || null,
            reference: reference.trim() || null,
            commentaire: commentaire.trim() || null,
          },
          { onSuccess: onClose },
        );
      }}
    >
      <DialogHeader>
        <DialogTitle>{SENS_PAIEMENT[prerempli.sens]}</DialogTitle>
        <DialogDescription className="capitalize">{libellePeriode(prerempli.periode)}</DialogDescription>
      </DialogHeader>

      {avertissement && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{avertissement}</p>}

      <div className="grid gap-1.5">
        <Label htmlFor="montant">Montant ({prerempli.devise === "EUR" ? "€" : "FCFA"})</Label>
        <Input id="montant" inputMode="decimal" autoFocus value={montant} onChange={(e) => setMontant(e.target.value.replace(",", "."))} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="statut">Statut</Label>
          <NativeSelect id="statut" value={statut} onChange={(e) => setStatut(e.target.value as StatutPaiement)}>
            <NativeSelectOption disabled={Boolean(avertissement)} value="PAYE">Payé</NativeSelectOption>
            <NativeSelectOption value="EN_ATTENTE">En attente</NativeSelectOption>
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="mode">Mode</Label>
          <NativeSelect id="mode" value={mode} onChange={(e) => setMode(e.target.value as ModePaiement | "")}>
            <NativeSelectOption value="">Non précisé</NativeSelectOption>
            {(Object.keys(MODE_PAIEMENT) as ModePaiement[]).map((m) => (
              <NativeSelectOption key={m} value={m}>
                {MODE_PAIEMENT[m]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="reference">Référence (facultatif)</Label>
        <Input id="reference" maxLength={100} placeholder="Ex : numéro de transaction" value={reference} onChange={(e) => setReference(e.target.value)} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="commentaire">Commentaire (facultatif)</Label>
        <Input id="commentaire" maxLength={255} value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
      </div>

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" disabled={!/^\d+(?:\.\d{1,2})?$/.test(montant) || !Number(montant) || enregistrer.isPending}>
          {enregistrer.isPending && <Loader2Icon className="animate-spin" />}
          Enregistrer
        </Button>
      </DialogFooter>
    </form>
  );
}
