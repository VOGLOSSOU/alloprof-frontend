"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircleIcon, CalendarPlusIcon, Loader2Icon, PencilIcon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { UNITE_TARIF } from "@/lib/labels";
import { formatCreneau, formatDate, formatMontant, nomComplet, trierCreneaux } from "@/lib/format";
import type { AssignationComplete, UniteTarif } from "@/lib/types";
import { useGenererSeances, useModifierAssignation, useRemplacerCreneaux } from "@/hooks/use-admin";
import { CreneauxEditor, validerCreneaux, type CreneauSaisi } from "@/components/admin/creneaux-editor";
import { decalerPeriode, libellePeriode, periodeCourante } from "@/components/calendrier-mois";
import { InfoList } from "@/components/info-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

function Planning({ assignation }: { assignation: AssignationComplete }) {
  const [edition, setEdition] = useState<CreneauSaisi[] | null>(null);
  const [erreurs, setErreurs] = useState<Record<number, string>>({});
  const remplacer = useRemplacerCreneaux(assignation.id);
  const modifiable = assignation.statut !== "TERMINEE";

  const commencer = () =>
    setEdition(
      trierCreneaux(assignation.creneaux).map((c) => ({
        jourSemaine: c.jourSemaine,
        heureDebut: c.heureDebut.slice(0, 5),
        heureFin: c.heureFin.slice(0, 5),
      })),
    );

  const enregistrer = () => {
    if (!edition) return;
    const verification = validerCreneaux(edition);
    setErreurs(verification.erreurs);
    if (verification.globale || Object.keys(verification.erreurs).length) return;
    remplacer.mutate(edition, { onSuccess: () => setEdition(null) });
  };

  const erreurApi = remplacer.error instanceof ApiError ? remplacer.error.message : remplacer.error ? "Une erreur est survenue" : null;
  const conflitId = erreurApi ? /#(\d+)/.exec(erreurApi)?.[1] : undefined;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle>Planning de la semaine</CardTitle>
        {modifiable && !edition && (
          <Button variant="outline" size="sm" onClick={commencer}>
            <PencilIcon />
            Modifier
          </Button>
        )}
      </CardHeader>
      <CardContent className="grid gap-4">
        {edition ? (
          <>
            <CreneauxEditor
              value={edition}
              onChange={(valeur) => {
                setEdition(valeur);
                if (Object.keys(erreurs).length) setErreurs(validerCreneaux(valeur).erreurs);
              }}
              erreurs={erreurs}
            />
            {erreurApi && (
              <Alert variant="destructive">
                <AlertCircleIcon />
                <AlertTitle>Planning impossible</AlertTitle>
                <AlertDescription>
                  <p>{erreurApi}</p>
                  {conflitId && (
                    <Link href={`/admin/assignations/${conflitId}`} className="font-medium underline underline-offset-2">
                      Voir l&apos;assignation n° {conflitId}
                    </Link>
                  )}
                </AlertDescription>
              </Alert>
            )}
            <p className="text-sm text-muted-foreground">
              Les séances à venir non commencées sont recréées selon le nouveau planning. Le client et le professeur sont prévenus.
            </p>
            <div className="flex gap-2">
              <Button onClick={enregistrer} disabled={remplacer.isPending}>
                {remplacer.isPending && <Loader2Icon className="animate-spin" />}
                Enregistrer le planning
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setEdition(null);
                  setErreurs({});
                  remplacer.reset();
                }}
              >
                Annuler
              </Button>
            </div>
          </>
        ) : (
          <ul className="grid gap-1 text-sm font-medium">
            {trierCreneaux(assignation.creneaux).map((creneau) => (
              <li key={creneau.id}>{formatCreneau(creneau)}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function Conditions({ assignation }: { assignation: AssignationComplete }) {
  const [edition, setEdition] = useState(false);
  const [valeurs, setValeurs] = useState({
    uniteTarif: assignation.uniteTarif,
    tarifClient: String(Number(assignation.tarifClient)),
    tarifProf: String(Number(assignation.tarifProf)),
    dateFin: assignation.dateFin ?? "",
  });
  const modifier = useModifierAssignation(assignation.id);
  const modifiable = assignation.statut !== "TERMINEE";
  const marge = Number(valeurs.tarifClient) - Number(valeurs.tarifProf);

  const lignes = [
    { label: "Client", valeur: `${nomComplet(assignation.demande.client.user)} · ${assignation.demande.client.user.telephone}` },
    { label: "Professeur", valeur: `${nomComplet(assignation.professeur.user)} · ${assignation.professeur.user.telephone}` },
    {
      label: "Période",
      valeur: `Du ${formatDate(assignation.dateDebut, "d MMMM yyyy")}${assignation.dateFin ? ` au ${formatDate(assignation.dateFin, "d MMMM yyyy")}` : ", sans date de fin"}`,
    },
    { label: "Tarif client", valeur: `${formatMontant(assignation.tarifClient, assignation.devise)} ${UNITE_TARIF[assignation.uniteTarif]}` },
    { label: "Tarif professeur", valeur: `${formatMontant(assignation.tarifProf, assignation.devise)} ${UNITE_TARIF[assignation.uniteTarif]}` },
    { label: "Marge", valeur: `${formatMontant(Number(assignation.tarifClient) - Number(assignation.tarifProf), assignation.devise)} ${UNITE_TARIF[assignation.uniteTarif]}` },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle>Conditions</CardTitle>
        {modifiable && !edition && (
          <Button variant="outline" size="sm" onClick={() => setEdition(true)}>
            <PencilIcon />
            Modifier
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {edition ? (
          <form
            noValidate
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              modifier.mutate(
                {
                  uniteTarif: valeurs.uniteTarif,
                  tarifClient: Number(valeurs.tarifClient),
                  tarifProf: Number(valeurs.tarifProf),
                  dateFin: valeurs.dateFin || null,
                },
                { onSuccess: () => setEdition(false) },
              );
            }}
          >
            <div className="grid gap-1.5">
              <p className="text-sm text-muted-foreground">Les tarifs changent à partir du mois en cours. Les mois passés et les mois déjà réglés conservent leur tarif.</p>
              <Label htmlFor="uniteTarif">Unité du tarif</Label>
              <NativeSelect
                id="uniteTarif"
                value={valeurs.uniteTarif}
                onChange={(e) => setValeurs({ ...valeurs, uniteTarif: e.target.value as UniteTarif })}
              >
                {(Object.keys(UNITE_TARIF) as UniteTarif[]).map((u) => (
                  <NativeSelectOption key={u} value={u}>
                    {UNITE_TARIF[u]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="tarifClient">Tarif client</Label>
                <Input id="tarifClient" inputMode="decimal" value={valeurs.tarifClient} onChange={(e) => setValeurs({ ...valeurs, tarifClient: e.target.value.replace(",", ".") })} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="tarifProf">Tarif professeur</Label>
                <Input id="tarifProf" inputMode="decimal" value={valeurs.tarifProf} onChange={(e) => setValeurs({ ...valeurs, tarifProf: e.target.value.replace(",", ".") })} />
              </div>
            </div>
            <p className={marge < 0 ? "text-sm font-medium text-destructive" : "text-sm text-muted-foreground"}>
              Marge : {formatMontant(marge, assignation.devise)} {UNITE_TARIF[valeurs.uniteTarif]}
            </p>
            <div className="grid gap-1.5">
              <Label htmlFor="dateFin">Date de fin (facultatif)</Label>
              <Input id="dateFin" type="date" min={assignation.dateDebut} value={valeurs.dateFin} onChange={(e) => setValeurs({ ...valeurs, dateFin: e.target.value })} />
              <p className="text-xs text-muted-foreground">Avancer la date de fin supprime les séances prévues après elle.</p>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={modifier.isPending || ![valeurs.tarifClient, valeurs.tarifProf].every((n) => /^\d+(?:\.\d{1,2})?$/.test(n))}>
                {modifier.isPending && <Loader2Icon className="animate-spin" />}
                Enregistrer
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEdition(false)}>
                Annuler
              </Button>
            </div>
          </form>
        ) : (
          <InfoList lignes={lignes} />
        )}
      </CardContent>
    </Card>
  );
}

function PlanifierMois({ assignation }: { assignation: AssignationComplete }) {
  const options = [2, 3, 4, 5, 6].map((n) => decalerPeriode(periodeCourante(), n));
  const [choix, setChoix] = useState(0);
  const generer = useGenererSeances(assignation.id);
  if (assignation.statut !== "ACTIVE") return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Planifier à l&apos;avance</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <p className="text-sm text-muted-foreground">
          Les séances du mois en cours et du mois suivant sont créées automatiquement. Vous pouvez en planifier plus loin.
        </p>
        <div className="flex flex-wrap gap-2">
          <NativeSelect aria-label="Mois à planifier" value={choix} onChange={(e) => setChoix(Number(e.target.value))}>
            {options.map((periode, index) => (
              <NativeSelectOption key={index} value={index}>
                {libellePeriode(periode)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button variant="outline" disabled={generer.isPending} onClick={() => generer.mutate(options[choix])}>
            {generer.isPending ? <Loader2Icon className="animate-spin" /> : <CalendarPlusIcon />}
            Planifier
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function OngletPlanning({ assignation }: { assignation: AssignationComplete }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="grid gap-6">
        <Planning assignation={assignation} />
        <PlanifierMois assignation={assignation} />
      </div>
      <Conditions key={assignation.updatedAt} assignation={assignation} />
    </div>
  );
}
