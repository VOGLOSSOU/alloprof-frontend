"use client";

import { Communes } from "@/components/communes";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircleIcon, ArrowLeftIcon, Loader2Icon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { applyApiErrors, emailSchema, telephoneSchema } from "@/lib/forms";
import { SEXE } from "@/lib/labels";
import type { Invitation, Sexe } from "@/lib/types";
import { useCreerProfesseur } from "@/hooks/use-admin";
import { useReferentiels } from "@/hooks/use-referentiels";
import { InvitationDialog } from "@/components/admin/invitation-dialog";
import { ChipGroup } from "@/components/chip-group";
import { ChoiceGroup } from "@/components/choice-group";
import { FormField } from "@/components/form-field";
import { ErrorState, ListSkeleton } from "@/components/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const auMoinsUn = (quoi: string) => z.array(z.number()).min(1, `Choisissez au moins ${quoi}`);

const schema = z.object({
  prenom: z.string().trim().min(1, "Le prénom est obligatoire").max(100),
  nom: z.string().trim().min(1, "Le nom est obligatoire").max(100),
  email: emailSchema,
  telephone: telephoneSchema,
  sexe: z.enum(["HOMME", "FEMME"]).nullable(),
  bio: z.string().trim().max(2000, "2000 caractères maximum"),
  specialiteIds: auMoinsUn("une matière"),
  villeIds: auMoinsUn("une ville"),
  niveauIds: auMoinsUn("un niveau"),
});

type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;

const CHAMPS = ["prenom", "nom", "email", "telephone", "sexe", "bio", "specialiteIds", "villeIds", "niveauIds"] as const;
const SEXES: Sexe[] = ["FEMME", "HOMME"];

/** "1,4,7" → [1, 4, 7] */
function ids(valeur: string | null) {
  return (valeur ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0);
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

export function ProfesseurForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Venu d'une demande sans prof compatible : on y revient une fois le prof créé.
  const demandeId = Number(searchParams.get("demandeId")) || null;
  const sexeParam = searchParams.get("sexe");

  const referentiels = useReferentiels();
  const creer = useCreerProfesseur();
  const [cree, setCree] = useState<{
    invitation: Invitation;
    prof: { prenom: string; nom: string; telephone: string; email: string };
  } | null>(null);

  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: {
      prenom: "",
      nom: "",
      email: "",
      telephone: "",
      sexe: sexeParam === "HOMME" || sexeParam === "FEMME" ? sexeParam : null,
      bio: "",
      specialiteIds: ids(searchParams.get("specialiteIds")),
      villeIds: ids(searchParams.get("villeIds")),
      niveauIds: ids(searchParams.get("niveauIds")),
    },
  });
  const { errors } = form.formState;
  const retour = demandeId ? `/admin/demandes/${demandeId}` : "/admin/professeurs";

  if (referentiels.isPending) return <ListSkeleton count={3} className="h-28" />;
  if (referentiels.isError) return <ErrorState error={referentiels.error} onRetry={() => referentiels.refetch()} />;

  const { villes, specialites } = referentiels.data;
  const niveaux = [...referentiels.data.niveaux].sort((a, b) => a.ordre - b.ordre);

  const envoyer = form.handleSubmit((values) =>
    creer.mutate(
      { ...values, bio: values.bio || undefined },
      {
        onSuccess: ({ invitation }) =>
          setCree({
            invitation,
            prof: { prenom: values.prenom, nom: values.nom, telephone: values.telephone, email: values.email },
          }),
        onError: (error) => applyApiErrors(error, form.setError, CHAMPS),
      },
    ),
  );

  const globalError =
    creer.error instanceof ApiError && creer.error.fieldErrors.length === 0
      ? creer.error.message
      : creer.error && !(creer.error instanceof ApiError)
        ? "Une erreur est survenue"
        : null;

  return (
    <>
      <Button asChild variant="ghost" className="-ml-2.5 mb-2">
        <Link href={retour}>
          <ArrowLeftIcon />
          {demandeId ? "Retour à la demande" : "Professeurs"}
        </Link>
      </Button>

      <form onSubmit={envoyer} noValidate className="grid max-w-3xl gap-6">
        {globalError && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertDescription>{globalError}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Identité</CardTitle>
            <CardDescription>Le professeur recevra un lien pour choisir son mot de passe.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Prénom" error={errors.prenom?.message} {...form.register("prenom")} />
              <FormField label="Nom" error={errors.nom?.message} {...form.register("nom")} />
              <FormField label="Email" type="email" inputMode="email" error={errors.email?.message} {...form.register("email")} />
              <FormField
                label="Téléphone (WhatsApp)"
                type="tel"
                inputMode="tel"
                placeholder="+33 6 12 34 56 78"
                error={errors.telephone?.message}
                {...form.register("telephone")}
              />
            </div>
            <div className="grid gap-2">
              <Label asChild>
                <span>Sexe (recommandé)</span>
              </Label>
              <Controller
                control={form.control}
                name="sexe"
                render={({ field }) => (
                  <ChoiceGroup
                    label="Sexe"
                    options={SEXES.map((sexe) => ({ value: sexe, label: SEXE[sexe] }))}
                    value={field.value ?? null}
                    onChange={field.onChange}
                    allowDeselect
                  />
                )}
              />
              <p className="text-sm text-muted-foreground">
                Il sert à respecter la préférence des clients qui demandent un homme ou une femme.
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="bio">Présentation (facultatif)</Label>
              <Textarea
                id="bio"
                rows={3}
                placeholder="Ex : professeur de maths certifié, 8 ans d'expérience au collège"
                aria-invalid={errors.bio ? true : undefined}
                {...form.register("bio")}
              />
              <FieldError id="bio-error" message={errors.bio?.message} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ce qu&apos;il enseigne</CardTitle>
            <CardDescription>Ces choix décident des demandes pour lesquelles il apparaît comme compatible.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            {(
              [
                { name: "specialiteIds", label: "Matières", options: specialites.map((s) => ({ value: s.id, label: s.libelle })) },
                { name: "niveauIds", label: "Niveaux", options: niveaux.map((n) => ({ value: n.id, label: n.libelle })) },
                { name: "villeIds", label: "Villes", options: villes.map((v) => ({ value: v.id, label: v.nom })) },
              ] as const
            ).map(({ name, label, options }) => (
              <div key={name} className="grid gap-2">
                <Label asChild>
                  <span>{name === "villeIds" ? "Zone d’intervention" : label}</span>
                </Label>
                <Controller
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    name === "villeIds" ? (
                    <Communes multiple options={[...options]} value={field.value} onChange={field.onChange} />
                  ) : (<ChipGroup
                      label={label}
                      options={[...options]}
                      value={field.value}
                      onChange={field.onChange}
                      invalid={!!errors[name]}
                      describedBy={errors[name] ? `${name}-error` : undefined}
                    />)
                  )}
                />
                <FieldError id={`${name}-error`} message={errors[name]?.message} />
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" size="lg" className="h-11" disabled={creer.isPending}>
            {creer.isPending && <Loader2Icon className="animate-spin" />}
            Créer le professeur
          </Button>
          <Button asChild type="button" variant="outline" size="lg" className="h-11">
            <Link href={retour}>Annuler</Link>
          </Button>
        </div>
      </form>

      <InvitationDialog
        open={cree !== null}
        invitation={cree?.invitation ?? null}
        prof={cree?.prof ?? null}
        closeLabel={demandeId ? "Retour à la demande" : "Terminé"}
        onClose={() => router.push(retour)}
      />
    </>
  );
}
