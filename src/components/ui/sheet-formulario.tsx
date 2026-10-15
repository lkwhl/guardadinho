"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetCabecalho, SheetCorpo, SheetRodape } from "@/components/ui/sheet";

/**
 * Formulário em sheet de tela cheia (spec 038, RF52, padrão "O teclado não
 * esconde nada"): fechar + título + "Salvar" (texto) no topo, campos ≥16px
 * no corpo e o botão principal preso no rodapé, acima do teclado.
 * O `<form>` envolve tudo — os dois botões "Salvar" submetem.
 */
export function SheetFormulario({
  open,
  onOpenChange,
  titulo,
  onSubmit,
  salvando,
  rotuloSalvar = "Salvar",
  rotuloSalvando = "Salvando…",
  rodapeExtra,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  salvando?: boolean;
  rotuloSalvar?: string;
  rotuloSalvando?: string;
  /** Ação secundária no rodapé (ex.: "Excluir"). */
  rodapeExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} tamanho="cheia">
      <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <SheetCabecalho
          variante="cheia"
          titulo={titulo}
          acao={
            <Button type="submit" variant="texto" size="sm" disabled={salvando} className="mr-1">
              {rotuloSalvar}
            </Button>
          }
        />
        <SheetCorpo className="flex flex-col gap-5 pt-2">{children}</SheetCorpo>
        <SheetRodape>
          {rodapeExtra}
          <Button type="submit" size="lg" carregando={salvando}>
            {salvando ? rotuloSalvando : rotuloSalvar}
          </Button>
        </SheetRodape>
      </form>
    </Sheet>
  );
}
