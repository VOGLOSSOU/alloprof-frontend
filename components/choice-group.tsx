"use client";

import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChoiceGroupProps<T extends string | number> {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
  /** Libellé lu par les lecteurs d'écran */
  label: string;
  /** Un second clic sur la puce choisie la désélectionne (champ facultatif). */
  allowDeselect?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/** Choix unique en puces (lieu, sexe du prof, rythme...). Pendant de ChipGroup. */
export function ChoiceGroup<T extends string | number>({
  options,
  value,
  onChange,
  label,
  allowDeselect,
  invalid,
  describedBy,
}: ChoiceGroupProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} aria-describedby={describedBy} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(selected && allowDeselect ? null : option.value)}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted",
              selected && "border-primary bg-primary/10 text-primary hover:bg-primary/15",
              invalid && !selected && "border-destructive/50",
            )}
          >
            {selected && <CheckIcon className="size-4" aria-hidden="true" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
