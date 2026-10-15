"use client";

import * as React from "react";

import { Sheet, SheetCorpo, useSheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/**
 * API de diálogo mantida para as telas que só recebem tokens (Compras,
 * Simulador — spec 038, RF54): renderiza como sheet do DS.
 */
interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
}

function Dialog({ open, onOpenChange, children, className }: DialogProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} className={className}>
      {children}
    </Sheet>
  );
}

function DialogContent({ className, ...props }: React.ComponentProps<"div">) {
  return <SheetCorpo className={cn("pt-3", className)} {...props} />;
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("space-y-1", className)} {...props} />;
}

function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  const { tituloId } = useSheet();
  return (
    <h2
      id={tituloId}
      className={cn("font-serif text-title-m font-semibold text-text-1", className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "sticky bottom-0 -mx-5 -mb-5 mt-5 flex gap-2 border-t border-divider bg-surface-raised px-5 pb-4 pt-3 [&>*]:flex-1",
        className
      )}
      {...props}
    />
  );
}

export { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter };
