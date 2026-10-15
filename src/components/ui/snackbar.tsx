"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { Toaster, useSonner } from "sonner";

import { PRAZO_DESFAZER_MS } from "@/lib/acoes-pendentes";

/**
 * Snackbar do DS (spec 038, RF24/RF30): inferior, superfície inversa, uma
 * ação de texto ("Desfazer"). Acima da barra inferior no celular; no rodapé
 * da coluna no desktop. Mensagens continuam saindo por `toast.*` do sonner.
 */
export function Snackbar() {
  return (
    <Toaster
      position="bottom-center"
      duration={PRAZO_DESFAZER_MS}
      visibleToasts={1}
      offset={{ bottom: 24 }}
      mobileOffset={{ bottom: "calc(76px + env(safe-area-inset-bottom))", left: 16, right: 16 }}
      icons={{
        success: <CircleCheck className="size-5" strokeWidth={2} />,
        error: <CircleAlert className="size-5" strokeWidth={2} />,
        warning: <TriangleAlert className="size-5" strokeWidth={2} />,
        info: <Info className="size-5" strokeWidth={2} />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-[10px] bg-surface-inverse py-2 pl-4 pr-2 text-text-inverse shadow-2 min-h-12 min-[980px]:w-[420px]",
          icon: "shrink-0 text-action-inverse",
          error: "[&_[data-icon]]:text-negative-fill",
          warning: "[&_[data-icon]]:text-caution-fill",
          content: "flex-1 py-1.5",
          title: "text-body-m font-medium",
          description: "text-caption text-text-inverse/80",
          actionButton:
            "alvo-toque ml-auto h-9 shrink-0 rounded-[6px] px-3 text-label font-semibold text-action-inverse hover:bg-white/10",
          closeButton: "hidden",
        },
      }}
    />
  );
}

/** Há snackbar visível? O FAB sobe para não ser coberto (RF11). */
export function useSnackbarVisivel() {
  const { toasts } = useSonner();
  return toasts.length > 0;
}
