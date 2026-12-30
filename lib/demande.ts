import {
  labelJourSouhaite,
  LIEU_COURS,
  PLAGE_HORAIRE,
  SEXE_PROF_SOUHAITE,
  TYPE_BENEFICIAIRE,
} from "@/lib/labels";
import { formatDuree, formatMontant } from "@/lib/format";
import type { Demande } from "@/lib/types";

export interface LigneInfo {
  label: string;
  valeur: string;
}

/** Titre lisible d'une demande : ses matières. */
export function matieresDemande(demande: Pick<Demande, "specialites">) {
  return demande.specialites.map((s) => s.libelle).join(", ") || "Demande";
}

/** "2 séances par semaine, 1 h 30 par séance" */
export function rythmeDemande(demande: Pick<Demande, "seancesParSemaine" | "dureeSeanceMinutes">) {
  return (
    [
      demande.seancesParSemaine
        ? `${demande.seancesParSemaine} séance${demande.seancesParSemaine > 1 ? "s" : ""} par semaine`
        : null,
      demande.dureeSeanceMinutes ? `${formatDuree(demande.dureeSeanceMinutes)} par séance` : null,
    ]
      .filter(Boolean)
      .join(", ") || "Pas de préférence"
  );
}

/** Le besoin exprimé par le client. */
export function infosDemande(demande: Demande): LigneInfo[] {
  return [
    { label: "Pour qui", valeur: TYPE_BENEFICIAIRE[demande.typeBeneficiaire] },
    { label: "Ville", valeur: [demande.ville.nom, demande.quartier].filter(Boolean).join(", ") },
    { label: "Niveau", valeur: demande.niveau.libelle },
    { label: "Matières", valeur: matieresDemande(demande) },
    { label: "Besoin", valeur: demande.description },
    { label: "Budget mensuel", valeur: demande.budget != null ? formatMontant(demande.budget, demande.devise) : "Non précisé" },
    { label: "Attentes sur le professeur", valeur: demande.caracteristiquesProf || "Aucune" },
  ];
}

/** Les préférences pratiques : lieu, jours, heures, rythme, sexe souhaité. */
export function preferencesDemande(demande: Demande): LigneInfo[] {
  return [
    { label: "Lieu des cours", valeur: LIEU_COURS[demande.lieuCours] },
    {
      label: "Jours",
      valeur: demande.joursSouhaites?.length
        ? demande.joursSouhaites.map(labelJourSouhaite).join(", ")
        : "Pas de préférence",
    },
    {
      label: "Heures",
      valeur: demande.plagesHoraires?.length
        ? demande.plagesHoraires.map((plage) => PLAGE_HORAIRE[plage]).join(", ")
        : "Pas de préférence",
    },
    { label: "Rythme", valeur: rythmeDemande(demande) },
    {
      label: "Professeur souhaité",
      valeur: demande.sexeProfSouhaite ? SEXE_PROF_SOUHAITE[demande.sexeProfSouhaite] : "Peu importe",
    },
  ];
}
