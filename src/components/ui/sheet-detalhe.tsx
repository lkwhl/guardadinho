"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { ValorDestaque } from "@/components/ui/card";
import { ItemAcao, LinhasDetalhe } from "@/components/ui/lista";
import { Sheet, SheetCabecalho, SheetCorpo, SheetRodape } from "@/components/ui/sheet";

export interface AcaoDetalhe {
  icone: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  titulo: string;
  subtitulo?: string;
  onClick: () => void;
  destrutivo?: boolean;
}

/**
 * Sheet de detalhe do DS (spec 038, RF40–RF43, ADR-006): título, valor em
 * destaque, subtítulo/badge, progresso, linhas rótulo/valor, switch
 * opcional, lista de ações e primário fixo. `confirmacaoExclusao` troca o
 * conteúdo pela confirmação inline (RF29) — nunca `window.confirm`.
 */
export function SheetDetalhe({
  open,
  onOpenChange,
  titulo,
  valor,
  sufixoValor,
  subtitulo,
  badge,
  progresso,
  linhas,
  extra,
  acoes,
  primario,
  confirmacaoExclusao,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  valor?: number;
  /** Texto ao lado do valor ("por mês"). */
  sufixoValor?: string;
  subtitulo?: React.ReactNode;
  badge?: React.ReactNode;
  progresso?: React.ReactNode;
  linhas?: { rotulo: string; valor: React.ReactNode; destaque?: boolean }[];
  /** Conteúdo entre as linhas e as ações (switch "Essencial na reserva"). */
  extra?: React.ReactNode;
  acoes?: AcaoDetalhe[];
  primario?: { rotulo: string; icone?: AcaoDetalhe["icone"]; onClick: () => void };
  confirmacaoExclusao?: {
    texto: string;
    onCancelar: () => void;
    onConfirmar: () => void;
  } | null;
}) {
  const Icone = primario?.icone;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetCabecalho titulo={<span className="block truncate">{titulo}</span>} />
      <SheetCorpo className="flex flex-col gap-4">
        {confirmacaoExclusao ? (
          <div className="flex flex-col gap-4 rounded-[14px] bg-negative-bg p-4">
            <p className="text-body-l text-text-1 text-pretty">{confirmacaoExclusao.texto}</p>
            <div className="flex gap-2 [&>*]:flex-1">
              <Button variant="outline" onClick={confirmacaoExclusao.onCancelar}>
                Cancelar
              </Button>
              <Button variant="perigo" onClick={confirmacaoExclusao.onConfirmar}>
                Excluir
              </Button>
            </div>
          </div>
        ) : (
          <>
            {(valor !== undefined || subtitulo || badge) && (
              <div className="flex flex-col gap-1">
                {valor !== undefined && (
                  <div className="flex items-baseline gap-2">
                    <ValorDestaque valor={valor} tamanho="xl" className="text-[34px] leading-10" />
                    {sufixoValor && <span className="text-body-m text-text-3">{sufixoValor}</span>}
                  </div>
                )}
                {(subtitulo || badge) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {subtitulo && <span className="text-body-m text-text-2">{subtitulo}</span>}
                    {badge}
                  </div>
                )}
              </div>
            )}
            {progresso}
            {linhas && linhas.length > 0 && <LinhasDetalhe linhas={linhas} />}
            {extra}
            {acoes && acoes.length > 0 && (
              <div className="-mx-3 flex flex-col">
                {acoes.map((acao) => (
                  <ItemAcao
                    key={acao.titulo}
                    icone={acao.icone}
                    titulo={acao.titulo}
                    subtitulo={acao.subtitulo}
                    destrutivo={acao.destrutivo}
                    tom="neutro"
                    semChevron
                    onClick={acao.onClick}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </SheetCorpo>
      {primario && !confirmacaoExclusao && (
        <SheetRodape>
          <Button size="lg" onClick={primario.onClick}>
            {Icone && <Icone className="size-5" />}
            {primario.rotulo}
          </Button>
        </SheetRodape>
      )}
    </Sheet>
  );
}
