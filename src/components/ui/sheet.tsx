"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Sheet construído sobre o elemento nativo `<dialog>` — sem Radix (o
 * projeto não usa a lib), aproveitando o foco/Esc/backdrop que o
 * navegador já resolve de graça (RNF02 da spec 002).
 */
interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "left" | "right";
  children: React.ReactNode;
}

function Sheet({ open, onOpenChange, side = "right", children }: SheetProps) {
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
        "m-0 h-dvh max-h-dvh w-full max-w-sm bg-card-bg p-0",
        "backdrop:bg-zinc-900/40",
        side === "right" ? "ml-auto border-l border-border" : "mr-auto border-r border-border"
      )}
    >
      {children}
    </dialog>
  );
}

function SheetContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex h-full flex-col p-6", className)} {...props} />;
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("space-y-1", className)} {...props} />;
}

function SheetTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      className={cn("font-serif text-lg font-semibold text-ink", className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("mt-auto flex justify-end gap-2 pt-4", className)} {...props} />
  );
}

export { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter };
