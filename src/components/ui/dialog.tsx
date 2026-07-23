"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Modal centralizado sobre `<dialog>` nativo — mesma base do Sheet
 * (foco/Esc/backdrop de graça), mas dimensionado ao conteúdo e centralizado
 * na tela em vez de fixado numa borda.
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
        "m-auto max-h-[calc(100vh-2rem)] w-full max-w-md rounded-[14px] border border-border bg-card-bg p-0",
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
        "flex max-h-[calc(100vh-2rem)] flex-col overflow-y-auto p-6",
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
    <div className={cn("mt-6 flex justify-end gap-2", className)} {...props} />
  );
}

export { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter };
