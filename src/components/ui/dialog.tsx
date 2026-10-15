"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Modal sobre `<dialog>` nativo — mesma base do Sheet (foco/Esc/backdrop de
 * graça). ≥980px: centralizado e dimensionado ao conteúdo. <980px: folha
 * inferior em largura total, com rolagem interna e rodapé fixo (spec 035,
 * RF16, ADR-004). Usa `dvh` para respeitar a barra do navegador e o teclado.
 */
interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
}

function Dialog({ open, onOpenChange, children, className }: DialogProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        // Clique no backdrop nativo do <dialog> chega com o próprio
        // elemento como alvo — clique em qualquer filho não fecha.
        if (event.target === dialogRef.current) onOpenChange(false);
      }}
      className={cn(
        "mx-0 mb-0 mt-auto max-h-[92dvh] w-full max-w-full rounded-t-[20px] border border-b-0 border-border bg-card-bg p-0",
        "min-[980px]:m-auto min-[980px]:max-h-[calc(100dvh-2rem)] min-[980px]:max-w-md min-[980px]:rounded-[14px] min-[980px]:border-b",
        "backdrop:bg-zinc-900/40",
        className
      )}
    >
      {children}
    </dialog>
  );
}

function DialogContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex max-h-[92dvh] flex-col overflow-y-auto p-5 min-[980px]:max-h-[calc(100dvh-2rem)] min-[980px]:p-6",
        className
      )}
      {...props}
    />
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("space-y-1", className)} {...props} />;
}

function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      className={cn("font-serif text-lg font-semibold text-ink", className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        // <980px: fixo no rodapé da área rolável, botões em largura igual,
        // acima da safe area (RF16). ≥980px: rodapé simples à direita.
        "sticky bottom-0 -mx-5 -mb-5 mt-4 flex gap-2 border-t border-border bg-card-bg px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 [&>*]:flex-1",
        "min-[980px]:static min-[980px]:mx-0 min-[980px]:mb-0 min-[980px]:mt-6 min-[980px]:justify-end min-[980px]:border-0 min-[980px]:p-0 min-[980px]:[&>*]:flex-none",
        className
      )}
      {...props}
    />
  );
}

export { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter };
