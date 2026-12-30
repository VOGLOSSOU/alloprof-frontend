"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { aujourdhui, formatDate, formatHeure } from "@/lib/format";
import type { SeanceClient } from "@/lib/types";
import type { AssignationClient } from "@/hooks/use-client-demandes";
import { CreneauxEditor, validerCreneaux, type CreneauSaisi } from "@/components/admin/creneaux-editor";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function useChangement(enregistrer: () => Promise<void>, fermer: () => void) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: enregistrer,
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ["client"] });
      toast.success("Planning mis à jour. Le professeur et l’administration ont été prévenus.");
      fermer();
    },
  });
}

export function DecalerCours({ seance }: { seance: SeanceClient }) {
  const [open, setOpen] = useState(false);
  const [dateSeance, date] = useState(seance.dateSeance);
  const [heureDebut, heure] = useState(seance.heureDebut.slice(0, 5));
  const mutation = useChangement(() => api.patch<void>(`/client/seances/${seance.id}/decaler`, { dateSeance, heureDebut }), () => setOpen(false));
  if (seance.statut !== "PREVUE" || seance.assignation.statut !== "ACTIVE" || seance.dateSeance < aujourdhui()) return null;
  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); mutation.reset(); date(seance.dateSeance); heure(seance.heureDebut.slice(0, 5)); }}>
      <DialogTrigger asChild><Button size="sm" variant="outline" className="mt-2 w-fit">Décaler ce cours</Button></DialogTrigger>
      <DialogContent>
        <DialogTitle>Décaler le cours du {formatDate(seance.dateSeance)} à {formatHeure(seance.heureDebut)}</DialogTitle>
        <DialogDescription>Seul ce cours sera déplacé, pour la même durée. Le professeur et l’administration seront prévenus.</DialogDescription>
        <label className="grid gap-1 text-sm">Nouvelle date<Input type="date" min={aujourdhui()} value={dateSeance} onChange={(e) => date(e.target.value)} /></label>
        <label className="grid gap-1 text-sm">Début (heure de Paris)<Input type="time" value={heureDebut} onChange={(e) => heure(e.target.value)} /></label>
        {mutation.error && <p role="alert" className="text-destructive">{mutation.error.message}</p>}
        <Button disabled={!dateSeance || !heureDebut || mutation.isPending || (dateSeance === seance.dateSeance && heureDebut === seance.heureDebut.slice(0, 5))} onClick={() => mutation.mutate()}>Confirmer le décalage</Button>
      </DialogContent>
    </Dialog>
  );
}

export function PlanningFamille({ mission }: { mission: AssignationClient }) {
  const [open, setOpen] = useState(false);
  const initial = () => mission.creneaux.map((c) => ({ jourSemaine: c.jourSemaine, heureDebut: c.heureDebut.slice(0, 5), heureFin: c.heureFin.slice(0, 5) }));
  const [creneaux, modifier] = useState<CreneauSaisi[]>(initial);
  const mutation = useChangement(() => api.put<void>(`/client/assignations/${mission.id}/creneaux`, { creneaux }), () => setOpen(false));
  const { erreurs, globale } = validerCreneaux(creneaux);
  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); modifier(initial()); mutation.reset(); }}>
      <DialogTrigger asChild><Button variant="outline">Modifier la semaine type</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogTitle>Modifier les cours chaque semaine</DialogTitle>
        <DialogDescription>Conservez le nombre et la durée des cours. Les horaires sont ceux de Paris. Les cours déjà décalés ou dont le code a été affiché restent inchangés. Le professeur et l’administration seront prévenus.</DialogDescription>
        <CreneauxEditor value={creneaux} onChange={modifier} erreurs={erreurs} />
        {(globale || mutation.error) && <p role="alert" className="text-destructive">{globale || mutation.error?.message}</p>}
        <Button disabled={mutation.isPending || !!globale || !!Object.keys(erreurs).length || JSON.stringify(initial()) === JSON.stringify(creneaux)} onClick={() => mutation.mutate()}>Enregistrer les horaires</Button>
      </DialogContent>
    </Dialog>
  );
}
