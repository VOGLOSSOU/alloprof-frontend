"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { AlertCircleIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { passwordSchema } from "@/lib/forms";
import type { AuthResponse } from "@/lib/types";
import { PasswordField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const schema = z
  .object({ password: passwordSchema, confirmation: z.string() })
  .refine((values) => values.password === values.confirmation, {
    message: "Les deux mots de passe ne correspondent pas",
    path: ["confirmation"],
  });
type Values = z.infer<typeof schema>;

function LienInvalide() {
  return (
    <Alert variant="destructive">
      <AlertCircleIcon />
      <AlertDescription>
        Ce lien n&apos;est plus valide, demandez-en un nouveau à l&apos;administrateur.
      </AlertDescription>
    </Alert>
  );
}

/** Activation d'un compte prof : il choisit son mot de passe et se retrouve connecté. */
export function InvitationForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const { setSession } = useAuth();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "", confirmation: "" } });

  const accepter = useMutation({
    mutationFn: (values: Values) =>
      api.post<AuthResponse>("/auth/invitation/accept", { token, password: values.password }),
    meta: { silent: true },
    onSuccess: (session) => {
      setSession(session);
      toast.success("Compte activé, bienvenue !");
      router.replace("/prof");
    },
  });

  if (!token) return <LienInvalide />;
  if (accepter.error instanceof ApiError && accepter.error.status === 400 && accepter.error.fieldErrors.length === 0) {
    return <LienInvalide />;
  }

  const erreur =
    accepter.error instanceof ApiError ? accepter.error.message : accepter.error ? "Une erreur est survenue" : null;

  return (
    <form onSubmit={form.handleSubmit((values) => accepter.mutate(values))} className="grid gap-4" noValidate>
      {erreur && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{erreur}</AlertDescription>
        </Alert>
      )}
      <PasswordField
        label="Mot de passe"
        autoComplete="new-password"
        hint="8 caractères minimum"
        autoFocus
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />
      <PasswordField
        label="Confirmer le mot de passe"
        autoComplete="new-password"
        error={form.formState.errors.confirmation?.message}
        {...form.register("confirmation")}
      />
      <Button
        type="submit"
        size="lg"
        className="h-11 w-full text-base"
        disabled={accepter.isPending || accepter.isSuccess}
      >
        {accepter.isPending && <Loader2Icon className="animate-spin" />}
        Activer mon compte
      </Button>
    </form>
  );
}
