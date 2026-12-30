"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircleIcon, ArrowLeftIcon, CalendarClockIcon, InfoIcon, Loader2Icon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { applyApiErrors } from "@/lib/forms";
import { matieresDemande, preferencesDemande } from "@/lib/demande";
import { UNITE_TARIF } from "@/lib/labels";
import { aujourdhui, formatMontant, nomComplet } from "@/lib/format";
import type { DemandeAdminDetail, UniteTarif } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  useAdminDemande,
  useCreerAssignation,
  useDemandesAssignables,
  useProfesseursCompatibles,
} from "@/hooks/use-admin";
import {
  apercuPlanning,
  CreneauxEditor,
  creneauxDepuisDemande,
  validerCreneaux,
  type CreneauSaisi,
} from "@/components/admin/creneaux-editor";
import { ChoiceGroup } from "@/components/choice-group";
import { FormField } from "@/components/form-field";
import { InfoList } from "@/components/info-list";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

const montant = z
  .string()
  .trim()
  .min(1, "Montant obligatoire")
  .refine((value) => /^\d+(?:[.,]\d{1,2})?$/.test(value.replace(/\s/g, "").replace(",", ".")), "Saisissez un montant en chiffres");

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide");

const schema = z
  .object({
    dateDebut: date,
    dateFin: z.union([date, z.literal("")]),
    uniteTarif: z.enum(["SEANCE", "HEURE", "MOIS"]),
    tarifClient: montant,
    tarifProf: montant,
  })
  .refine((v) => !v.dateFin || v.dateFin >= v.dateDebut, {
    path: ["dateFin"],
    message: "La date de fin doit être après la date de début",
  });

type Values = z.infer<typeof schema>;

const UNITES: UniteTarif[] = ["SEANCE", "HEURE", "MOIS"];
const nombre = (value: string | undefined) => Number((value ?? "").replace(/\s/g, "").replace(",", ".")) || 0;

/** Erreurs de l'API à afficher près des créneaux plutôt qu'en haut du formulaire. */
function estErreurPlanning(error: ApiError) {
  return error.code === "CONFLIT_PLANNING";
}

function FormulaireAssignation({ demande, professeurId }: { demande: DemandeAdminDetail; professeurId: number }) {
  const router = useRouter();
  const creer = useCreerAssignation();
  const [creneaux, setCreneaux] = useState<CreneauSaisi[]>(() => creneauxDepuisDemande(demande));
  const [erreursCreneaux, setErreursCreneaux] = useState<Record<number, string>>({});
  const [erreurPlanning, setErreurPlanning] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { dateDebut: aujourdhui(), dateFin: "", uniteTarif: "SEANCE", tarifClient: "", tarifProf: "" },
  });
  const { errors } = form.formState;
  const [dateDebut, dateFin, uniteTarif, tarifClient, tarifProf] = useWatch({
    control: form.control,
    name: ["dateDebut", "dateFin", "uniteTarif", "tarifClient", "tarifProf"],
  });
  const marge = nombre(tarifClient) - nombre(tarifProf);
  const apercu = apercuPlanning(creneaux, dateDebut, dateFin || null);
  const rappelRythme =
    demande.seancesParSemaine && demande.seancesParSemaine !== creneaux.length
      ? `Le client souhaite ${demande.seancesParSemaine} séance${demande.seancesParSemaine > 1 ? "s" : ""} par semaine.`
      : null;

  const changerCreneaux = (valeur: CreneauSaisi[]) => {
    setCreneaux(valeur);
    setErreurPlanning(null);
    // Les erreurs déjà affichées se mettent à jour au fil de la saisie.
    if (Object.keys(erreursCreneaux).length) setErreursCreneaux(validerCreneaux(valeur).erreurs);
  };

  const envoyer = form.handleSubmit((values) => {
    const verification = validerCreneaux(creneaux);
    setErreursCreneaux(verification.erreurs);
    setErreurPlanning(verification.globale);
    if (verification.globale || Object.keys(verification.erreurs).length) return;

    creer.mutate(
      {
        demandeId: demande.id,
        professeurId,
        dateDebut: values.dateDebut,
        dateFin: values.dateFin || null,
        uniteTarif: values.uniteTarif,
        tarifClient: nombre(values.tarifClient),
        tarifProf: nombre(values.tarifProf),
        creneaux,
      },
      {
        onSuccess: (assignation) => router.push(`/admin/assignations/${assignation.id}`),
        onError: (error) => {
          if (!(error instanceof ApiError)) return;
          if (estErreurPlanning(error)) setErreurPlanning(error.message);
          const parLigne: Record<number, string> = {};
          for (const { champ, message } of error.fieldErrors) {
            const ligne = /^creneaux\.(\d+)/.exec(champ);
            if (ligne) parLigne[Number(ligne[1])] = message;
          }
          if (Object.keys(parLigne).length) setErreursCreneaux(parLigne);
          applyApiErrors(error, form.setError, ["dateDebut", "dateFin", "uniteTarif", "tarifClient", "tarifProf"]);
        },
      },
    );
  });

  const erreurGlobale =
    creer.error instanceof ApiError && !estErreurPlanning(creer.error) && creer.error.fieldErrors.length === 0
      ? creer.error.message
      : creer.error && !(creer.error instanceof ApiError)
        ? "Une erreur est survenue"
        : null;
  // "... (assignation #12)" : lien direct vers la mission en conflit.
  const conflitId = erreurPlanning ? /#(\d+)/.exec(erreurPlanning)?.[1] : undefined;

  return (
    <form onSubmit={envoyer} noValidate className="grid gap-6">
      {erreurGlobale && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{erreurGlobale}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Période et tarifs</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Date de début" type="date" error={errors.dateDebut?.message} {...form.register("dateDebut")} />
            <FormField
              label="Date de fin (facultatif)"
              type="date"
              hint="Sans date de fin, la mission continue jusqu'à ce qu'on la termine."
              error={errors.dateFin?.message}
              {...form.register("dateFin")}
            />
          </div>
          <div className="grid gap-2">
            <Label asChild>
              <span>Unité de tarif</span>
            </Label>
            <Controller
              control={form.control}
              name="uniteTarif"
              render={({ field }) => (
                <ChoiceGroup
                  label="Unité de tarif"
                  options={UNITES.map((unite) => ({ value: unite, label: UNITE_TARIF[unite] }))}
                  value={field.value}
                  onChange={(unite) => unite && field.onChange(unite)}
                />
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              label="Tarif client"
              inputMode="decimal"
              hint={(demande.devise === "EUR" ? "€ " : "FCFA ") + UNITE_TARIF[uniteTarif]}
              error={errors.tarifClient?.message}
              {...form.register("tarifClient")}
            />
            <FormField
              label="Tarif professeur"
              inputMode="decimal"
              hint={(demande.devise === "EUR" ? "€ " : "FCFA ") + UNITE_TARIF[uniteTarif]}
              error={errors.tarifProf?.message}
              {...form.register("tarifProf")}
            />
            <div className="grid content-start gap-1.5">
              <span className="text-sm font-medium">Marge</span>
              <p
                className={cn(
                  "flex h-11 items-center rounded-lg border bg-muted/40 px-3 text-base font-semibold md:h-9",
                  marge < 0 ? "text-destructive" : "text-foreground",
                )}
                aria-live="polite"
              >
                {formatMontant(marge, demande.devise)}
              </p>
              {marge < 0 && <p className="text-sm text-destructive">Le professeur est payé plus que le client ne paie.</p>}
            </div>
          </div>
          {demande.budget != null && (
            <p className="text-sm text-muted-foreground">
              Budget mensuel indiqué par le client : {formatMontant(demande.budget, demande.devise)}.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Planning de la semaine</CardTitle>
          <CardDescription>Pré-rempli avec les jours, l&apos;heure et la durée souhaités par le client.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {rappelRythme && (
            <Alert>
              <InfoIcon />
              <AlertDescription>{rappelRythme}</AlertDescription>
            </Alert>
          )}
          <CreneauxEditor value={creneaux} onChange={changerCreneaux} erreurs={erreursCreneaux} />
          {erreurPlanning && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertTitle>Planning impossible</AlertTitle>
              <AlertDescription>
                <p>{erreurPlanning}</p>
                {conflitId && (
                  <Link href={`/admin/assignations/${conflitId}`} className="font-medium underline underline-offset-2">
                    Voir l&apos;assignation n° {conflitId}
                  </Link>
                )}
              </AlertDescription>
            </Alert>
          )}
          {apercu && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarClockIcon className="size-4" aria-hidden="true" />
              {apercu}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" className="h-11" disabled={creer.isPending}>
          {creer.isPending && <Loader2Icon className="animate-spin" />}
          Créer l&apos;assignation
        </Button>
        <Button asChild type="button" variant="outline" size="lg" className="h-11">
          <Link href={`/admin/demandes/${demande.id}`}>Annuler</Link>
        </Button>
      </div>
    </form>
  );
}

export function AssignationNouvelle() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const demandeId = Number(searchParams.get("demandeId")) || 0;
  const professeurId = Number(searchParams.get("professeurId")) || 0;

  const assignables = useDemandesAssignables();
  const demande = useAdminDemande(demandeId);
  const compatibles = useProfesseursCompatibles(demandeId);

  const choisir = (params: { demandeId?: number; professeurId?: number }) => {
    const search = new URLSearchParams();
    const d = params.demandeId ?? demandeId;
    if (d) search.set("demandeId", String(d));
    // Changer de demande remet le choix du prof à zéro : il dépend de la demande.
    const p = "demandeId" in params ? 0 : (params.professeurId ?? professeurId);
    if (p) search.set("professeurId", String(p));
    router.replace(`/admin/assignations/nouvelle?${search}`, { scroll: false });
  };

  const prof = compatibles.data?.find((p) => p.userId === professeurId);
  const dejaActive = demande.data?.assignations.find((a) => a.statut === "ACTIVE");
  // La demande en cours peut être assignée sans figurer dans la liste (ex. statut ASSIGNEE après une fin de mission).
  const options = [...(assignables.data ?? [])];
  if (demande.data && !options.some((d) => d.id === demande.data.id)) options.unshift(demande.data);

  return (
    <div className="grid gap-6">
      <Button asChild variant="ghost" className="-ml-2.5 justify-self-start">
        <Link href={demandeId ? `/admin/demandes/${demandeId}` : "/admin/demandes"}>
          <ArrowLeftIcon />
          {demandeId ? "Retour à la demande" : "Demandes"}
        </Link>
      </Button>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Demande</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <NativeSelect
              aria-label="Demande à assigner"
              className="w-full"
              value={demandeId || ""}
              onChange={(event) => choisir({ demandeId: Number(event.target.value) })}
            >
              <NativeSelectOption value="">Choisir une demande</NativeSelectOption>
              {options.map((d) => (
                <NativeSelectOption key={d.id} value={d.id}>
                  n° {d.id} · {nomComplet(d.client.user)} · {matieresDemande(d)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {demandeId > 0 &&
              (demande.isPending ? (
                <ListSkeleton count={1} className="h-40" />
              ) : demande.isError ? (
                <ErrorState error={demande.error} onRetry={() => demande.refetch()} />
              ) : (
                <InfoList
                  lignes={[
                    { label: "Client", valeur: `${nomComplet(demande.data.client.user)} · ${demande.data.client.user.telephone}` },
                    { label: "Matières", valeur: `${matieresDemande(demande.data)} (${demande.data.niveau.libelle})` },
                    ...preferencesDemande(demande.data),
                    {
                      label: "Budget mensuel",
                      valeur: demande.data.budget != null ? formatMontant(demande.data.budget, demande.data.devise) : "Non précisé",
                    },
                  ]}
                />
              ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Professeur</CardTitle>
            <CardDescription>Parmi les professeurs compatibles avec la demande.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <NativeSelect
              aria-label="Professeur à assigner"
              className="w-full"
              disabled={!demandeId || compatibles.isPending}
              value={prof ? professeurId : ""}
              onChange={(event) => choisir({ professeurId: Number(event.target.value) })}
            >
              <NativeSelectOption value="">Choisir un professeur</NativeSelectOption>
              {compatibles.data?.map((p) => (
                <NativeSelectOption key={p.userId} value={p.userId}>
                  {nomComplet(p.user)} · {p.assignationsActives} mission(s) en cours
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {prof && (
              <InfoList
                lignes={[
                  { label: "Téléphone", valeur: prof.user.telephone },
                  { label: "Matières couvertes", valeur: prof.specialites.map((s) => s.libelle).join(", ") },
                  { label: "Missions en cours", valeur: String(prof.assignationsActives) },
                ]}
              />
            )}
            {professeurId > 0 && compatibles.isSuccess && !prof && (
              <p className="text-sm text-destructive">Ce professeur n&apos;est pas compatible avec cette demande.</p>
            )}
            {compatibles.isSuccess && compatibles.data.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucun professeur compatible avec cette demande.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {!demandeId || !professeurId ? (
        <EmptyState
          icon={CalendarClockIcon}
          title="Choisissez une demande et un professeur"
          description="Le formulaire de planning s'affiche ensuite."
        />
      ) : dejaActive ? (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Cette demande a déjà une mission en cours</AlertTitle>
          <AlertDescription>
            <p>Terminez-la d&apos;abord pour assigner un autre professeur.</p>
            <Link href={`/admin/assignations/${dejaActive.id}`} className="font-medium underline underline-offset-2">
              Voir l&apos;assignation n° {dejaActive.id}
            </Link>
          </AlertDescription>
        </Alert>
      ) : demande.data && prof ? (
        <FormulaireAssignation key={`${demande.data.id}-${prof.userId}`} demande={demande.data} professeurId={prof.userId} />
      ) : null}
    </div>
  );
}
