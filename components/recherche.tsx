"use client";

import { useEffect, useState } from "react";
import { SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";

/** Champ de recherche : prévient le parent 300 ms après la dernière frappe. */
export function Recherche({
  valeur,
  onChange,
  placeholder = "Rechercher",
}: {
  valeur: string;
  onChange: (valeur: string) => void;
  placeholder?: string;
}) {
  const [texte, setTexte] = useState(valeur);

  useEffect(() => {
    if (texte.trim() === valeur) return;
    const timer = window.setTimeout(() => onChange(texte.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [texte, valeur, onChange]);

  return (
    <div className="relative w-full sm:w-72">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={texte}
        onChange={(event) => setTexte(event.target.value)}
        className="pl-8"
      />
    </div>
  );
}
