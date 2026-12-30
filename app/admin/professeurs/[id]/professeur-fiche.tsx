"use client";

import { Communes } from "@/components/communes";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircleIcon, ArrowLeftIcon, Loader2Icon, MailIcon, PhoneIcon, SendIcon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { applyApiErrors, emailSchema, telephoneSchema } from "@/lib/forms";
import { matieresDemande } from "@/lib/demande";
import { DISPONIBILITE, SEXE, STATUT_ASSIGNATION, STATUT_COMPTE } from "@/lib/labels";
import { formatDate, nomComplet } from "@/lib/format";
import type { Disponibilite, Invitation, ProfesseurDetail, Sexe } from "@/lib/types";
import { useAdminProfesseur, useChangerStatutCompte, useModifierProfesseur, useNouvelleInvitation } from "@/hooks/use-admin";
import { useReferentiels } from "@/hooks/use-referentiels";
import { InvitationDialog } from "@/components/admin/invitation-dialog";
import { ChipGroup } from "@/components/chip-group";
import { ChoiceGroup } from "@/components/choice-group";
import { FormField } from "@/components/form-field";
import { StatutBadge } from "@/components/statut-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  prenom: z.string().trim().min(1, "Le prénom est obligatoire").max(100),
  nom: z.string().trim().min(1, "Le nom est obligatoire").max(100),
  email: emailSchema,
  telephone: telephoneSchema,
  sexe: z.enum(["HOMME", "FEMME"]).nullable(),
  bio: z.string().trim().max(5000),
  disponibilite: z.enum(["DISPONIBLE", "INDISPONIBLE"]),
  specialiteIds: z.array(z.number()).min(1, "Au moins une matière"),
  villeIds: z.array(z.number()).min(1, "Au moins une ville"),
  niveauIds: z.array(z.number()).min(1, "Au moins un niveau"),
});
type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;
const FIELDS = ["prenom", "nom", "email", "telephone", "sexe", "bio", "disponibilite", "specialiteIds", "villeIds", "niveauIds"] as const;

function FormulaireProf({ prof }: { prof: ProfesseurDetail }) {
  const referentiels = useReferentiels();
  const modifier = useModifierProfesseur(prof.userId);
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: {
      prenom: prof.user.prenom,
      nom: prof.user.nom,
      email: prof.user.email,
      telephone: prof.user.telephone,
      sexe: prof.sexe,
      bio: prof.bio ?? "",
      disponibilite: prof.disponibilite,
      specialiteIds: prof.specialites.map((s) => s.id),
      villeIds: prof.villes.map((v) => v.id),
      niveauIds: prof.niveaux.map((n) => n.id),
    },
  });
  const { errors, isDirty } = form.formState;
  const valeurs = useWatch({ control: form.control });

  const erreurGlobale =
    modifier.error instanceof ApiError && modifier.error.fieldErrors.length === 0
      ? modifier.error.message
      : modifier.error && !(modifier.error instanceof ApiError)
        ? "Une erreur est survenue"
        : null;

  const groupes = referentiels.data
    ? ([
        ["specialiteIds", "Matières", referentiels.data.specialites.map((s) => ({ value: s.id, label: s.libelle }))],
        ["villeIds", "Villes", [...referentiels.data.villes, ...prof.villes].map((v) => ({ value: v.id, label: v.nom }))],
        ["niveauIds", "Niveaux", [...referentiels.data.niveaux].sort((a, b) => a.ordre - b.ordre).map((n) => ({ value: n.id, label: n.libelle }))],
      ] as const)
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informations</CardTitle>
        <CardDescription>Les matières, villes et niveaux servent à proposer ce professeur sur les demandes compatibles.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={form.handleSubmit((values) =>
            modifier.mutate(
              { ...values, bio: values.bio || null },
              {
                onSuccess: () => form.reset(values),
                onError: (error) => applyApiErrors(error, form.setError, FIELDS),
              },
            ),
          )}
        >
          {erreurGlobale && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{erreurGlobale}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Prénom" error={errors.prenom?.message} {...form.register("prenom")} />
            <FormField label="Nom" error={errors.nom?.message} {...form.register("nom")} />
            <FormField label="Email" type="email" error={errors.email?.message} {...form.register("email")} />
            <FormField label="Téléphone" type="tel" error={errors.telephone?.message} {...form.register("telephone")} />
          </div>
          <div className="grid gap-2">
            <Label asChild>
              <span>Sexe</span>
            </Label>
            <ChoiceGroup
              label="Sexe"
              options={(Object.keys(SEXE) as Sexe[]).map((s) => ({ value: s, label: SEXE[s] }))}
              value={valeurs.sexe ?? null}
              onChange={(sexe) => form.setValue("sexe", sexe, { shouldDirty: true })}
              allowDeselect
            />
            <p className="text-xs text-muted-foreground">Sert à respecter la préférence des clients qui demandent un homme ou une femme.</p>
          </div>
          <div className="grid gap-2">
            <Label asChild>
              <span>Disponibilité pour de nouvelles missions</span>
            </Label>
            <ChoiceGroup
              label="Disponibilité"
              options={(Object.keys(DISPONIBILITE) as Disponibilite[]).map((d) => ({ value: d, label: DISPONIBILITE[d].label }))}
              value={valeurs.disponibilite ?? null}
              onChange={(d) => d && form.setValue("disponibilite", d, { shouldDirty: true })}
            />
          </div>
          {groupes.map(([name, label, options]) => (
            <div key={name} className="grid gap-2">
              {name === "villeIds" ? (
                <Communes multiple options={[...options]} value={valeurs.villeIds ?? []}
                  onChange={(ids) => form.setValue("villeIds", ids, { shouldDirty: true, shouldValidate: true })} />
              ) : (<>
                <Label asChild>
                <span>{label}</span>
              </Label>
              <ChipGroup
                label={label}
                options={[...options]}
                value={valeurs[name] ?? []}
                onChange={(ids) => form.setValue(name, ids, { shouldDirty: true, shouldValidate: true })}
                invalid={!!errors[name]}
              />
              </>)}
              {errors[name] && <p className="text-sm text-destructive">{errors[name]?.message}</p>}
            </div>
          ))}
          <div className="grid gap-1.5">
            <Label htmlFor="bio">Présentation (facultatif)</Label>
            <Textarea id="bio" rows={4} {...form.register("bio")} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={!isDirty || modifier.isPending}>
              {modifier.isPending && <Loader2Icon className="animate-spin" />}
              Enregistrer
            </Button>
            {isDirty && (
              <Button type="button" variant="ghost" onClick={() => form.reset()}>
                Annuler les changements
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Compte({ prof }: { prof: ProfesseurDetail }) {
  const invitation = useNouvelleInvitation(prof.userId);
  const statut = useChangerStatutCompte();
  const [lien, setLien] = useState<Invitation | null>(null);
  const actif = Number(prof.user.compteActive) === 1;
  const suspendu = prof.user.statut === "SUSPENDU";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Compte</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 text-sm">
        <div className="flex flex-wrap gap-2">
          <StatutBadge value={STATUT_COMPTE[prof.user.statut]} />
          {actif ? (
            <Badge variant="outline" className="border-green-200 bg-green-50 text-green-700">
              Compte activé
            </Badge>
          ) : (
            <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
              Invitation en attente
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button asChild variant="outline">
            <a href={`tel:${prof.user.telephone}`}>
              <PhoneIcon />
              Appeler
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={`mailto:${prof.user.email}`}>
              <MailIcon />
              Email
            </a>
          </Button>
        </div>
        {!actif && (
          <div className="grid gap-2">
            <p className="text-muted-foreground">Le professeur n&apos;a pas encore choisi son mot de passe. S&apos;il a perdu le lien ou s&apos;il a expiré :</p>
            <Button
              disabled={invitation.isPending}
              onClick={() => invitation.mutate(undefined, { onSuccess: (data) => setLien(data.invitation) })}
            >
              {invitation.isPending ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
              Générer un nouveau lien d&apos;invitation
            </Button>
          </div>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant={suspendu ? "outline" : "destructive"} className="justify-self-start">
              {suspendu ? "Réactiver le compte" : "Suspendre le compte"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{suspendu ? "Réactiver ce compte ?" : "Suspendre ce compte ?"}</AlertDialogTitle>
              <AlertDialogDescription>
                {suspendu
                  ? `${nomComplet(prof.user)} pourra de nouveau se connecter.`
                  : `${nomComplet(prof.user)} ne pourra plus se connecter, immédiatement. Ses missions ne sont pas modifiées.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                variant={suspendu ? "default" : "destructive"}
                onClick={() => statut.mutate({ id: prof.userId, statut: suspendu ? "ACTIF" : "SUSPENDU" })}
              >
                {suspendu ? "Réactiver" : "Suspendre"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
      <InvitationDialog
        open={lien !== null}
        invitation={lien}
        prof={{ prenom: prof.user.prenom, nom: prof.user.nom, telephone: prof.user.telephone, email: prof.user.email }}
        onClose={() => setLien(null)}
      />
    </Card>
  );
}

function Missions({ prof }: { prof: ProfesseurDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Missions</CardTitle>
      </CardHeader>
      <CardContent>
        {prof.assignations.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune mission pour l&apos;instant.</p>
        ) : (
          <ul className="grid gap-2">
            {prof.assignations.map((a) => (
              <li key={a.id}>
                <Link href={`/admin/assignations/${a.id}`} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm hover:bg-muted/50">
                  <span>
                    <span className="font-medium">{nomComplet(a.demande.client.user)}</span>
                    <span className="block text-muted-foreground">
                      {matieresDemande(a.demande)} · depuis le {formatDate(a.dateDebut)}
                    </span>
                  </span>
                  <StatutBadge value={STATUT_ASSIGNATION[a.statut]} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function ProfesseurFiche() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const query = useAdminProfesseur(id);

  if (!Number.isInteger(id) || id <= 0 || (query.error instanceof ApiError && query.error.status === 404)) {
    return <EmptyState title="Professeur introuvable" />;
  }
  if (query.isPending) return <ListSkeleton count={2} className="h-48" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const prof = query.data;
  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <Button asChild variant="ghost" className="-ml-2.5 mb-2 justify-self-start">
          <Link href="/admin/professeurs">
            <ArrowLeftIcon />
            Professeurs
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">{nomComplet(prof.user)}</h1>
        <p className="text-sm text-muted-foreground">
          {prof.user.email} · {prof.user.telephone}
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <FormulaireProf key={prof.user.email + prof.disponibilite} prof={prof} />
        <div className="grid gap-6">
          <Compte prof={prof} />
          <Missions prof={prof} />
        </div>
      </div>
    </div>
  );
}
