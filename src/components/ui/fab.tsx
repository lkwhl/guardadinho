"use client";

import { Plus } from "lucide-react";

import { useSnackbarVisivel } from "@/components/ui/snackbar";
import { cn } from "@/lib/utils";

/**
 * FAB estendido do DS (spec 038, RF10/RF11): 56px, raio 18, a 16px da borda
 * e acima da barra inferior; sobe quando há snackbar. ≥980px fica no canto
 * inferior direito da coluna.
 */
export function Fab({
  rotulo,
  onClick,
  icone: Icone = Plus,
}: {
  rotulo: string;
  onClick: () => void;
  icone?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}) {
  const snackbar = useSnackbarVisivel();

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "fixed right-4 z-20 flex h-14 items-center gap-2 rounded-[18px] bg-action pl-4 pr-5 text-label font-semibold text-action-text shadow-2",
        "transition-[bottom,background-color,scale] duration-[200ms] ease-standard hover:bg-action-hover active:scale-[0.98] active:bg-action-pressed",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        snackbar
          ? "bottom-[calc(144px+env(safe-area-inset-bottom))] min-[980px]:bottom-24"
          : "bottom-[calc(80px+env(safe-area-inset-bottom))] min-[980px]:bottom-8",
        "min-[980px]:right-8"
      )}
    >
      <Icone className="size-[22px]" strokeWidth={2} />
      {rotulo}
    </button>
  );
}
