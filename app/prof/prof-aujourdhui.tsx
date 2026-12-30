"use client";

import { useRef, useState } from "react";
import { CheckCircle2Icon, Loader2Icon, LockIcon, MapPinIcon, PhoneIcon, SunIcon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { matieresDemande } from "@/lib/demande";
import { MAX_TENTATIVES } from "@/lib/labels";
import { aujourdhui, formatDate, formatDateHeure, formatHeure, nomComplet } from "@/lib/format";
import type { SeanceProf } from "@/lib/types";
import { useProfSeances, useValiderSeance } from "@/hooks/use-espace";
import { decalerPeriode, periodeCourante } from "@/components/calendrier-mois";
import { PageHeader } from "@/components/page-header";
import { SeanceBadge } from "@/components/seance-badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function SaisieCode({ seance }: { seance: SeanceProf }) {
  const [code, setCode] = useState("");
  const champ = useRef<HTMLInputElement>(null);
  const valider = useValiderSeance();
  const bloquee = seance.tentativesEchouees >= MAX_TENTATIVES;

  if (bloquee) {
    return (
      <Alert variant="destructive">
        <LockIcon />
        <AlertDescription>Validation bloquée après {MAX_TENTATIVES} codes faux : l&apos;administrateur a été prévenu.</AlertDescription>
      </Alert>
    );
  }

  const erreur = valider.error instanceof ApiError ? valider.error.message : valider.error ? "Une erreur est survenue" : null;
  const envoyer = (valeur: string) =>
    valider.mutate(
      { id: seance.id, code: valeur },
      {
        onError: () => {
          setCode("");
          // Le champ garde le focus pour retaper le code sans recliquer.
          window.setTimeout(() => champ.current?.focus());
        },
      },
    );

  return (
    <form
      noValidate
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.length === 6) envoyer(code);
      }}
    >
      {!seance.codeGenereLe && (
        <p className="text-sm text-muted-foreground">
          Le client n&apos;a pas encore ouvert son code : demandez-lui d&apos;ouvrir l&apos;application Trouve Un Prof.
        </p>
      )}
      <label htmlFor={`code-${seance.id}`} className="text-sm font-medium">
        Code du client
      </label>
      <Input
        ref={champ}
        id={`code-${seance.id}`}
        value={code}
        onChange={(event) => {
          const chiffres = event.target.value.replace(/\D/g, "").slice(0, 6);
          setCode(chiffres);
          if (chiffres.length === 6 && !valider.isPending) envoyer(chiffres);
        }}
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        placeholder="••••••"
        readOnly={valider.isPending}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur ? `code-${seance.id}-erreur` : undefined}
        className="h-14 text-center font-mono text-3xl tracking-[0.5em] md:text-3xl"
      />
      {erreur && (
        <p id={`code-${seance.id}-erreur`} className="text-sm font-medium text-destructive">
          {erreur}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={code.length !== 6 || valider.isPending}>
        {valider.isPending && <Loader2Icon className="animate-spin" />}
        Valider ma présence
      </Button>
    </form>
  );
}

function CarteSeance({ seance }: { seance: SeanceProf }) {
  const { demande } = seance.assignation;
  const client = demande.client;
  return (
    <Card className={cn(seance.statut === "EFFECTUEE" && "border-green-300 bg-green-50/50")}>
      <CardContent className="grid gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-0.5">
            <span className="text-lg font-semibold">
              {formatHeure(seance.heureDebut)} - {formatHeure(seance.heureFin)}
            </span>
            <span className="text-sm">
              {nomComplet(client.user)} · {matieresDemande(demande)} ({demande.niveau.libelle})
            </span>
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPinIcon className="size-3.5" />
              {[client.adresse, demande.quartier, demande.ville.nom].filter(Boolean).join(", ")}
            </span>
          </div>
          <SeanceBadge seance={seance} />
        </div>
        <Button asChild variant="outline" className="h-10 justify-self-start">
          <a href={`tel:${client.user.telephone}`}>
            <PhoneIcon />
            Appeler {client.user.prenom}
          </a>
        </Button>
        {seance.statut === "PREVUE" && <SaisieCode seance={seance} />}
        {seance.statut === "EFFECTUEE" && (
          <p className="flex items-center gap-2 text-sm font-medium text-green-700">
            <CheckCircle2Icon className="size-4" />
            Présence validée {seance.dateValidation ? `le ${formatDateHeure(seance.dateValidation)}` : ""}
          </p>
        )}
        {seance.statut === "ANNULEE" && seance.motifAnnulation && (
          <p className="text-sm text-muted-foreground">Motif : {seance.motifAnnulation}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function ProfAujourdhui() {
  const user = useUser();
  const courante = periodeCourante();
  const query = useProfSeances(courante);
  const suivant = useProfSeances(decalerPeriode(courante, 1));
  const today = aujourdhui();

  const duJour = (query.data ?? []).filter((s) => s.dateSeance === today);
  const prochaines = [...(query.data ?? []), ...(suivant.data ?? [])]
    .filter((s) => s.dateSeance > today && s.statut === "PREVUE")
    .sort((a, b) => a.dateSeance.localeCompare(b.dateSeance) || a.heureDebut.localeCompare(b.heureDebut))
    .slice(0, 3);

  return (
    <div className="grid gap-8">
      <section className="grid gap-3">
        <PageHeader title={`Bonjour ${user.prenom}`} description={formatDate(today, "EEEE d MMMM yyyy")} />
        <h2 className="text-lg font-semibold">Mes cours aujourd&apos;hui</h2>
        {query.isPending ? (
          <ListSkeleton count={1} className="h-56" />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : duJour.length === 0 ? (
          <EmptyState icon={SunIcon} title="Pas de cours aujourd'hui" description="Vos prochains cours sont listés ci-dessous." />
        ) : (
          <ul className="grid gap-3">
            {duJour.map((seance) => (
              <li key={seance.id}>
                <CarteSeance seance={seance} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Prochains cours</h2>
        {prochaines.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun cours prévu pour le moment.</p>
        ) : (
          <ul className="grid gap-2">
            {prochaines.map((seance) => (
              <li key={seance.id} className="rounded-xl border bg-card p-3 text-sm">
                <span className="font-medium capitalize">{formatDate(seance.dateSeance, "EEEE d MMMM")}</span>
                {" · "}
                {formatHeure(seance.heureDebut)} - {formatHeure(seance.heureFin)}
                <div className="text-muted-foreground">
                  {nomComplet(seance.assignation.demande.client.user)} · {matieresDemande(seance.assignation.demande)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
