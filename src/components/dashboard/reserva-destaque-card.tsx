"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAtualizarConfiguracaoReserva } from "@/hooks/use-configuracao-reserva";
import type { ReservaResultado } from "@/lib/queries/projecao";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const MESES_ABREVIADOS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function formatarMesLabel(mesReferencia: string) {
  const [ano, mes] = mesReferencia.split("-");
  return `${MESES_ABREVIADOS[Number(mes) - 1]} de ${ano}`;
}

interface ReservaDestaqueCardProps {
  reserva: ReservaResultado;
}

/**
 * "Nesse ritmo, em Dez/2026 você terá R$X guardado" — número de destaque
 * (RF08, spec 010) com anel de progresso da meta (RF07, spec 011 — hero
 * row), e edição inline da meta percentual (RF01, ADR-005 da spec 010: sem
 * tela de configurações dedicada só para este campo).
 */
export function ReservaDestaqueCard({ reserva }: ReservaDestaqueCardProps) {
  const horizonte12 = reserva.projetada.find((p) => p.horizonte_meses === 12) ?? null;
  const atualizar = useAtualizarConfiguracaoReserva();
  const [editando, setEditando] = useState(false);
  const metaPct = Math.round(reserva.meta_percentual * 100);
  const [percentualInput, setPercentualInput] = useState(String(metaPct));

  function salvarMeta() {
    const percentual = Number(percentualInput) / 100;
    if (!Number.isFinite(percentual) || percentual < 0 || percentual > 1) {
      toast.error("Informe um percentual entre 0 e 100");
      return;
    }

    atualizar.mutate(
      { meta_percentual: percentual },
      {
        onSuccess: () => {
          toast.success("Meta de reserva atualizada");
          setEditando(false);
        },
        onError: (error) => toast.error(error.message),
      }
    );
  }

  return (
    <div className="flex flex-col justify-center gap-2.5 rounded-2xl border border-border bg-card-bg px-6 py-6">
      {editando ? (
        <div className="flex items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="meta_percentual">Meta (%)</Label>
            <Input
              id="meta_percentual"
              type="number"
              min={0}
              max={100}
              value={percentualInput}
              onChange={(event) => setPercentualInput(event.target.value)}
            />
          </div>
          <Button type="button" size="sm" onClick={salvarMeta} disabled={atualizar.isPending}>
            {atualizar.isPending ? "Salvando..." : "Salvar"}
          </Button>
          <button
            type="button"
            onClick={() => setEditando(false)}
            className="h-9 px-2 text-xs text-ink-muted-text underline hover:text-ink"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <div
              className="flex size-[72px] shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(var(--accent) ${metaPct * 3.6}deg, var(--divider) 0deg)`,
              }}
            >
              <div className="flex size-[54px] items-center justify-center rounded-full bg-card-bg text-[13px] font-semibold text-primary">
                {metaPct}%
              </div>
            </div>
            <div>
              <p className="text-[13px] text-ink-muted-text">Reserva em 12 meses</p>
              {horizonte12 ? (
                <p className="font-serif text-[22px] font-semibold text-ink">
                  {formatterMoeda.format(horizonte12.valor)}
                </p>
              ) : (
                <p className="text-sm text-ink-muted-text">
                  Sem dado suficiente — clique em &quot;Gerar projeção&quot; na tela
                  de Transações.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-ink-muted-text">
              Guardando {metaPct}% do seu livre por mês
              {horizonte12 && ` — nesse ritmo, em ${formatarMesLabel(horizonte12.mes_final)}`}
            </p>
            <button
              type="button"
              onClick={() => setEditando(true)}
              className="shrink-0 text-xs text-ink-muted-text underline hover:text-ink"
            >
              Editar meta
            </button>
          </div>
        </>
      )}
    </div>
  );
}
