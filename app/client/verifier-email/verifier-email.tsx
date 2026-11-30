"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { AlertCircleIcon, Loader2Icon, MailIcon, RotateCwIcon } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth, useUser } from "@/lib/auth";
import type { User } from "@/lib/types";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DELAI_RENVOI = 60;

/** Destination une fois l'email confirmé : `next` s'il reste dans l'espace client. */
function destination(next: string | null) {
  return next && next.startsWith("/client/") && !next.startsWith("/client/verifier-email")
    ? next
    : "/client/demandes/nouvelle";
}

export function VerifierEmail() {
  const user = useUser();
  const { setUser } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [code, setCode] = useState("");
  const [attente, setAttente] = useState(0);
  const champ = useRef<HTMLInputElement>(null);
  // Email déjà confirmé en arrivant sur la page : retour à l'accueil client.
  const [dejaVerifie] = useState(() => Boolean(user.emailVerifieLe));

  useEffect(() => {
    if (dejaVerifie) router.replace("/client");
  }, [dejaVerifie, router]);

  // Compte à rebours avant de pouvoir redemander un code.
  useEffect(() => {
    if (attente <= 0) return;
    const timer = window.setTimeout(() => setAttente((secondes) => secondes - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [attente]);

  const verifier = useMutation({
    mutationFn: (valeur: string) => api.post<User>("/auth/email/verifier", { code: valeur }),
    meta: { silent: true },
    onSuccess: (maj) => {
      setUser(maj);
      toast.success("Adresse email confirmée");
      router.replace(destination(next));
    },
    onError: () => {
      setCode("");
      // Le champ garde le focus pour retaper le code sans recliquer.
      window.setTimeout(() => champ.current?.focus());
    },
  });

  const renvoyer = useMutation({
    mutationFn: () => api.post<{ message: string }>("/auth/email/renvoyer"),
    meta: { silent: true },
    onSuccess: () => {
      verifier.reset();
      setCode("");
      setAttente(DELAI_RENVOI);
      toast.success(`Nouveau code envoyé à ${user.email}`);
      champ.current?.focus();
    },
    onError: (error) => {
      // 429 : l'API indique le nombre de secondes restantes.
      const secondes = error instanceof ApiError && error.status === 429 ? Number(/(\d+)/.exec(error.message)?.[1]) : 0;
      if (secondes > 0) setAttente(secondes);
    },
  });

  const saisir = (valeur: string) => {
    const chiffres = valeur.replace(/\D/g, "").slice(0, 6);
    setCode(chiffres);
    // Envoi automatique dès que les 6 chiffres sont saisis.
    if (chiffres.length === 6 && !verifier.isPending) verifier.mutate(chiffres);
  };

  const erreurVerification =
    verifier.error instanceof ApiError ? verifier.error.message : verifier.error ? "Une erreur est survenue" : null;
  // Un 429 avec un délai se lit déjà sur le bouton ; sans délai (limite générale), on affiche le message.
  const erreurRenvoi =
    renvoyer.error instanceof ApiError
      ? renvoyer.error.status === 429 && attente > 0
        ? null
        : renvoyer.error.message
      : renvoyer.error
        ? "Une erreur est survenue"
        : null;

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Confirmez votre adresse email"
        description="Une étape rapide avant d'envoyer votre première demande."
      />

      <Card>
        <CardContent className="grid gap-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MailIcon className="size-5" />
            </span>
            <p className="text-sm">
              Nous avons envoyé un code à 6 chiffres à <span className="font-semibold break-all">{user.email}</span>.
              Saisissez-le ci-dessous. Pensez à regarder dans vos spams.
            </p>
          </div>

          <form
            noValidate
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (code.length === 6) verifier.mutate(code);
            }}
          >
            <Label htmlFor="code">Code reçu par email</Label>
            <Input
              ref={champ}
              id="code"
              value={code}
              onChange={(event) => saisir(event.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              placeholder="••••••"
              aria-invalid={erreurVerification ? true : undefined}
              aria-describedby={erreurVerification ? "code-error" : undefined}
              readOnly={verifier.isPending}
              className="h-14 text-center font-mono text-3xl tracking-[0.5em] md:text-3xl"
            />
            {erreurVerification && (
              <p id="code-error" className="text-sm text-destructive">
                {erreurVerification}
              </p>
            )}
            <Button type="submit" size="lg" className="mt-2 h-11 w-full text-base" disabled={code.length !== 6 || verifier.isPending}>
              {verifier.isPending && <Loader2Icon className="animate-spin" />}
              Confirmer
            </Button>
          </form>

          {erreurRenvoi && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{erreurRenvoi}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-2 border-t pt-4 text-sm">
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={attente > 0 || renvoyer.isPending}
              onClick={() => renvoyer.mutate()}
            >
              {renvoyer.isPending ? <Loader2Icon className="animate-spin" /> : <RotateCwIcon />}
              {attente > 0 ? `Renvoyer un code dans ${attente} s` : "Renvoyer un code"}
            </Button>
            <Button
              type="button"
              variant="link"
              className="h-auto justify-self-center text-muted-foreground"
              onClick={() => router.push("/inscription?recommencer=1")}
            >
              Ce n&apos;est pas la bonne adresse ? Recommencer l&apos;inscription
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
