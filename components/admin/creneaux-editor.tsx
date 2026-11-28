"use client";

import { eachDayOfInterval, endOfMonth, format, getISODay, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { JOURS_SEMAINE, jourSouhaiteToSemaine } from "@/lib/labels";
import type { Demande, JourSemaine, PlageHoraire } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

/** Créneau en cours de saisie, heures au format "HH:MM". */
export interface CreneauSaisi {
  jourSemaine: JourSemaine;
  heureDebut: string;
  heureFin: string;
}

const MAX_CRENEAUX = 21;
const DEBUT_PAR_PLAGE: Record<PlageHoraire, string> = { MATIN: "09:00", APRES_MIDI: "14:00", SOIR: "17:00" };
const JOURS = Object.keys(JOURS_SEMAINE).map(Number) as JourSemaine[];

function ajouterMinutes(heure: string, minutes: number) {
  const [h, m] = heure.split(":").map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Planning de départ tiré des préférences du client : jours, plage horaire et durée. */
export function creneauxDepuisDemande(
  demande: Pick<Demande, "joursSouhaites" | "plagesHoraires" | "dureeSeanceMinutes">,
): CreneauSaisi[] {
  const debut = demande.plagesHoraires?.length ? DEBUT_PAR_PLAGE[demande.plagesHoraires[0]] : "16:00";
  const fin = ajouterMinutes(debut, demande.dureeSeanceMinutes ?? 120);
  const jours = demande.joursSouhaites?.length ? demande.joursSouhaites.map(jourSouhaiteToSemaine) : [1 as JourSemaine];
  return jours.map((jourSemaine) => ({ jourSemaine, heureDebut: debut, heureFin: fin }));
}

/**
 * Vérification locale, pour le confort : fin après début et pas de chevauchement le même jour.
 * L'API refait ces contrôles et vérifie en plus les conflits avec les autres missions du prof.
 */
export function validerCreneaux(creneaux: CreneauSaisi[]) {
  const erreurs: Record<number, string> = {};
  if (creneaux.length === 0) return { erreurs, globale: "Ajoutez au moins un créneau" };
  creneaux.forEach((c, i) => {
    if (!c.heureDebut || !c.heureFin) erreurs[i] = "Indiquez l'heure de début et de fin";
    else if (c.heureFin <= c.heureDebut) erreurs[i] = "L'heure de fin doit être après l'heure de début";
  });
  creneaux.forEach((a, i) => {
    creneaux.forEach((b, j) => {
      if (j <= i || erreurs[i] || erreurs[j] || a.jourSemaine !== b.jourSemaine) return;
      if (a.heureDebut < b.heureFin && b.heureDebut < a.heureFin) {
        erreurs[j] = `Chevauche le créneau du ${JOURS_SEMAINE[a.jourSemaine].toLowerCase()} ${a.heureDebut}-${a.heureFin}`;
      }
    });
  });
  return { erreurs, globale: null as string | null };
}

/** "2 séances par semaine, soit environ 9 séances en novembre" (du jour de début à la fin du mois). */
export function apercuPlanning(creneaux: CreneauSaisi[], dateDebut: string, dateFin: string | null) {
  if (!creneaux.length || !/^\d{4}-\d{2}-\d{2}$/.test(dateDebut)) return null;
  const debut = parseISO(dateDebut);
  let fin = endOfMonth(debut);
  if (dateFin && /^\d{4}-\d{2}-\d{2}$/.test(dateFin) && parseISO(dateFin) < fin) fin = parseISO(dateFin);
  if (fin < debut) return null;
  const parJour = new Map<number, number>();
  creneaux.forEach((c) => parJour.set(c.jourSemaine, (parJour.get(c.jourSemaine) ?? 0) + 1));
  const total = eachDayOfInterval({ start: debut, end: fin }).reduce(
    (somme, jour) => somme + (parJour.get(getISODay(jour)) ?? 0),
    0,
  );
  const mois = format(debut, "MMMM", { locale: fr });
  const n = creneaux.length;
  return `${n} séance${n > 1 ? "s" : ""} par semaine, soit environ ${total} séance${total > 1 ? "s" : ""} en ${mois}`;
}

export function CreneauxEditor({
  value,
  onChange,
  erreurs = {},
}: {
  value: CreneauSaisi[];
  onChange: (creneaux: CreneauSaisi[]) => void;
  /** Erreur par ligne (index) */
  erreurs?: Record<number, string>;
}) {
  const modifier = (index: number, patch: Partial<CreneauSaisi>) =>
    onChange(value.map((c, i) => (i === index ? { ...c, ...patch } : c)));

  const ajouter = () => {
    const dernier = value.at(-1);
    onChange([
      ...value,
      dernier
        ? { ...dernier, jourSemaine: ((dernier.jourSemaine % 7) + 1) as JourSemaine }
        : { jourSemaine: 1, heureDebut: "16:00", heureFin: "18:00" },
    ]);
  };

  return (
    <div className="grid gap-3">
      <ul className="grid gap-2">
        {value.map((creneau, index) => {
          const erreur = erreurs[index];
          const idErreur = `creneau-${index}-erreur`;
          return (
            <li key={index} className="grid gap-1">
              <div
                className={cn(
                  "grid grid-cols-[1fr_auto] items-center gap-2 rounded-lg border bg-card p-2 sm:grid-cols-[10rem_1fr_1fr_auto]",
                  erreur && "border-destructive/60",
                )}
              >
                <NativeSelect
                  aria-label={`Jour du créneau ${index + 1}`}
                  className="col-span-2 w-full sm:col-span-1"
                  value={creneau.jourSemaine}
                  onChange={(event) => modifier(index, { jourSemaine: Number(event.target.value) as JourSemaine })}
                >
                  {JOURS.map((jour) => (
                    <NativeSelectOption key={jour} value={jour}>
                      {JOURS_SEMAINE[jour]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <div className="col-span-2 grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2 sm:contents">
                  <Input
                    type="time"
                    aria-label={`Heure de début du créneau ${index + 1}`}
                    aria-invalid={erreur ? true : undefined}
                    aria-describedby={erreur ? idErreur : undefined}
                    value={creneau.heureDebut}
                    onChange={(event) => modifier(index, { heureDebut: event.target.value })}
                  />
                  <span className="text-muted-foreground sm:hidden">à</span>
                  <Input
                    type="time"
                    aria-label={`Heure de fin du créneau ${index + 1}`}
                    aria-invalid={erreur ? true : undefined}
                    aria-describedby={erreur ? idErreur : undefined}
                    value={creneau.heureFin}
                    onChange={(event) => modifier(index, { heureFin: event.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Supprimer le créneau ${index + 1}`}
                    onClick={() => onChange(value.filter((_, i) => i !== index))}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </div>
              {erreur && (
                <p id={idErreur} className="text-sm text-destructive">
                  {erreur}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={ajouter}
        disabled={value.length >= MAX_CRENEAUX}
      >
        <PlusIcon />
        Ajouter un créneau
      </Button>
    </div>
  );
}
