"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { AlertCircleIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { passwordSchema } from "@/lib/forms";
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
        Ce lien est invalide ou a expiré.{" "}
        <Link href="/mot-de-passe-oublie" className="font-medium underline underline-offset-4">
          Demander un nouveau lien
        </Link>
      </AlertDescription>
    </Alert>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "", confirmation: "" } });

  const reset = useMutation({
    mutationFn: (values: Values) => api.post<{ message: string }>("/auth/password/reset", { token, password: values.password }),
    meta: { silent: true },
    onSuccess: () => {
      toast.success("Mot de passe modifié : vous pouvez vous connecter");
      router.replace("/connexion");
    },
  });

  if (!token) return <LienInvalide />;
  if (reset.error instanceof ApiError && reset.error.status === 400) return <LienInvalide />;

  const erreur =
    reset.error instanceof ApiError ? reset.error.message : reset.error ? "Une erreur est survenue" : null;

  return (
    <form onSubmit={form.handleSubmit((values) => reset.mutate(values))} className="grid gap-4" noValidate>
      {erreur && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{erreur}</AlertDescription>
        </Alert>
      )}
      <PasswordField
        label="Nouveau mot de passe"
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
      <Button type="submit" size="lg" className="h-11 w-full text-base" disabled={reset.isPending}>
        {reset.isPending && <Loader2Icon className="animate-spin" />}
        Enregistrer le mot de passe
      </Button>
    </form>
  );
}
