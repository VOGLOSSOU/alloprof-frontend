import type { LigneInfo } from "@/lib/demande";
import { cn } from "@/lib/utils";

/** Liste libellé / valeur, sur deux colonnes à partir de sm. */
export function InfoList({ lignes, className }: { lignes: LigneInfo[]; className?: string }) {
  return (
    <dl className={cn("grid gap-3 text-sm", className)}>
      {lignes.map(({ label, valeur }) => (
        <div key={label} className="grid gap-0.5 sm:grid-cols-[11rem_1fr] sm:gap-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium break-words whitespace-pre-line">{valeur}</dd>
        </div>
      ))}
    </dl>
  );
}
