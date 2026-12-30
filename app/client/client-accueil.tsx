"use client";

import Link from "next/link";
import { CheckCircle2Icon, ClipboardListIcon, CopyIcon, KeyRoundIcon, MessageCircleIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { useUser } from "@/lib/auth";
import { useClientDemandes } from "@/hooks/use-client-demandes";
import { useSeancesDuJour } from "@/hooks/use-espace";
import { formatHeure, nomComplet, waLink } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { DemandeCard } from "@/components/demande-card";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";

function DemandesRecentes() {
  const query = useClientDemandes({ page: 1, limit: 3 });

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (query.data.data.length === 0)
    return (
      <EmptyState
        icon={ClipboardListIcon}
        title="Aucune demande pour l'instant"
        description="Décrivez votre besoin et nous vous trouvons un professeur particulier."
      />
    );

  return (
    <ul className="grid gap-3">
      {query.data.data.map((demande) => (
        <li key={demande.id}>
          <DemandeCard demande={demande} href={`/client/demandes/${demande.id}`} />
        </li>
      ))}
    </ul>
  );
}

async function copierCode(code: string) {
  try {
    await navigator.clipboard.writeText(code);
    toast.success("Code copié");
  } catch {
    toast.error("Copie impossible : lisez le code à votre professeur");
  }
}

/** Code de présence du jour : à donner au prof au début du cours. Appeler la route génère le code. */
function CodesDuJour() {
  const query = useSeancesDuJour();

  if (query.isPending) return <ListSkeleton count={1} className="h-44" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (query.data.length === 0)
    return (
      <EmptyState
        icon={KeyRoundIcon}
        title="Pas de cours aujourd'hui"
        description="Les jours de cours, votre code de présence s'affiche ici : vous le donnez au professeur en début de séance."
      />
    );

  return (
    <ul className="grid gap-3">
      {query.data.map((seance) => {
        const prof = seance.assignation.professeur.user;
        const code = seance.codeSecret;
        return (
          <li key={seance.id}>
            <Card className="border-primary/30">
              <CardContent className="grid gap-4">
                <div>
                  <p className="font-semibold">
                    {formatHeure(seance.heureDebut)} - {formatHeure(seance.heureFin)}
                  </p>
                  <p className="text-sm text-muted-foreground">avec {nomComplet(prof)}</p>
                </div>
                <div className="grid gap-1 text-center">
                  <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Code du jour</span>
                  <span className="font-mono text-4xl font-bold tracking-[0.3em] text-primary" aria-label={`Code ${code.split("").join(" ")}`}>
                    {code.slice(0, 3)} {code.slice(3)}
                  </span>
                  <span className="text-sm text-muted-foreground">Donnez ce code à votre professeur au début du cours.</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="h-11" onClick={() => copierCode(code)}>
                    <CopyIcon />
                    Copier
                  </Button>
                  <Button asChild variant="outline" className="h-11">
                    <a href={waLink(prof.telephone, `Code Trouve Un Prof du jour : ${code}`)} target="_blank" rel="noopener noreferrer">
                      <MessageCircleIcon />
                      WhatsApp
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        );
      })}
      <li className="flex items-center gap-2 text-xs text-muted-foreground">
        <CheckCircle2Icon className="size-4" />
        Une fois le cours validé par le professeur, il disparaît de cette liste.
      </li>
    </ul>
  );
}

export function ClientAccueil() {
  const user = useUser();

  return (
    <div className="grid gap-8">
      <section className="grid gap-3">
        <PageHeader title={`Bonjour ${user.prenom}`} />
        <h2 className="text-lg font-semibold">Mes cours aujourd&apos;hui</h2>
        <CodesDuJour />
      </section>

      <section className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Mes demandes</h2>
          <Button asChild variant="link" className="px-0">
            <Link href="/client/demandes">Tout voir</Link>
          </Button>
        </div>
        <DemandesRecentes />
        <Button asChild size="lg" className="h-12 text-base">
          <Link href="/client/demandes/nouvelle">
            <PlusIcon />
            Nouvelle demande
          </Link>
        </Button>
      </section>
    </div>
  );
}
