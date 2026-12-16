"use client";

import { useState } from "react";
import { Loader2Icon, PauseIcon, PlayIcon, SquareIcon } from "lucide-react";
import type { AssignationComplete, StatutAssignation } from "@/lib/types";
import { useChangerStatutAssignation } from "@/hooks/use-admin";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

const CONFIRMATIONS: Record<StatutAssignation, { titre: string; texte: string; bouton: string }> = {
  SUSPENDUE: {
    titre: "Suspendre les cours ?",
    texte: "Les séances prévues à partir d'aujourd'hui sont annulées. Vous pourrez reprendre plus tard : elles seront alors rétablies.",
    bouton: "Suspendre",
  },
  ACTIVE: {
    titre: "Reprendre les cours ?",
    texte: "Les séances annulées par la suspension sont rétablies, et les suivantes sont planifiées.",
    bouton: "Reprendre",
  },
  TERMINEE: {
    titre: "Terminer cette assignation ?",
    texte: "C'est définitif : les séances à venir sont annulées et la date de fin passe à aujourd'hui.",
    bouton: "Terminer",
  },
};

/** Suspendre, reprendre ou terminer : boutons selon le statut, avec confirmation. */
export function ActionsStatut({ assignation }: { assignation: AssignationComplete }) {
  const changer = useChangerStatutAssignation(assignation.id);
  const [cible, setCible] = useState<StatutAssignation | null>(null);
  const [relancer, setRelancer] = useState(true);

  if (assignation.statut === "TERMINEE") return null;
  const confirmation = cible ? CONFIRMATIONS[cible] : null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {assignation.statut === "ACTIVE" ? (
          <Button variant="outline" onClick={() => setCible("SUSPENDUE")}>
            <PauseIcon />
            Suspendre
          </Button>
        ) : (
          <Button variant="outline" onClick={() => setCible("ACTIVE")}>
            <PlayIcon />
            Reprendre
          </Button>
        )}
        <Button variant="destructive" onClick={() => setCible("TERMINEE")}>
          <SquareIcon />
          Terminer
        </Button>
      </div>

      <AlertDialog open={cible !== null} onOpenChange={(open) => !open && !changer.isPending && setCible(null)}>
        {confirmation && cible && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirmation.titre}</AlertDialogTitle>
              <AlertDialogDescription>{confirmation.texte} Le client et le professeur sont prévenus.</AlertDialogDescription>
            </AlertDialogHeader>
            {cible === "TERMINEE" && (
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-primary"
                  checked={relancer}
                  onChange={(event) => setRelancer(event.target.checked)}
                />
                Remettre la demande en recherche (pour lui assigner un autre professeur)
              </label>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                variant={cible === "TERMINEE" ? "destructive" : "default"}
                disabled={changer.isPending}
                onClick={(event) => {
                  event.preventDefault();
                  changer.mutate(
                    { statut: cible, ...(cible === "TERMINEE" && { relancerDemande: relancer }) },
                    { onSuccess: () => setCible(null) },
                  );
                }}
              >
                {changer.isPending && <Loader2Icon className="animate-spin" />}
                {confirmation.bouton}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </>
  );
}
