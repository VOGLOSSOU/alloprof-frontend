"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { AlertCircleIcon, Loader2Icon, MailCheckIcon } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { emailSchema } from "@/lib/forms";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const schema = z.object({ email: emailSchema });
type Values = z.infer<typeof schema>;

export function MotDePasseOublieForm() {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const envoyer = useMutation({
    mutationFn: (values: Values) => api.post<{ message: string }>("/auth/password/forgot", values),
    meta: { silent: true },
  });

  // Même message que le compte existe ou non (l'API ne le révèle pas).
  if (envoyer.isSuccess) {
    return (
      <Alert>
        <MailCheckIcon />
        <AlertDescription>
          Si un compte existe avec l&apos;adresse {form.getValues("email")}, un email vient de partir avec un lien
          valable 1 heure. Pensez à regarder dans vos spams.
        </AlertDescription>
      </Alert>
    );
  }

  const erreur =
    envoyer.error instanceof ApiError ? envoyer.error.message : envoyer.error ? "Une erreur est survenue" : null;

  return (
    <form onSubmit={form.handleSubmit((values) => envoyer.mutate(values))} className="grid gap-4" noValidate>
      {erreur && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{erreur}</AlertDescription>
        </Alert>
      )}
      <FormField
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoFocus
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <Button type="submit" size="lg" className="h-11 w-full text-base" disabled={envoyer.isPending}>
        {envoyer.isPending && <Loader2Icon className="animate-spin" />}
        Envoyer le lien
      </Button>
    </form>
  );
}
