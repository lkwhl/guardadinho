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
 * (RF08, spec 010), com edição inline da meta percentual (RF01, ADR-005: sem
 * tela de configurações dedicada só para este campo).
 */
export function ReservaDestaqueCard({ reserva }: ReservaDestaqueCardProps) {
  const horizonte12 = reserva.projetada.find((p) => p.horizonte_meses === 12) ?? null;
  const atualizar = useAtualizarConfiguracaoReserva();
  const [editando, setEditando] = useState(false);
  const [percentualInput, setPercentualInput] = useState(
    String(Math.round(reserva.meta_percentual * 100))
  );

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
    <div className="rounded-md border border-border p-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Guardando {Math.round(reserva.meta_percentual * 100)}% do seu livre por mês
        </p>
        <button
          type="button"
          onClick={() => setEditando((valor) => !valor)}
          className="shrink-0 text-xs text-muted-foreground underline hover:text-foreground"
        >
          {editando ? "Cancelar" : "Editar meta"}
        </button>
      </div>

      {editando ? (
        <div className="mt-3 flex items-end gap-2">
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
        </div>
      ) : horizonte12 ? (
        <>
          <p className="text-4xl font-semibold text-foreground">
            {formatterMoeda.format(horizonte12.valor)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Nesse ritmo, em {formatarMesLabel(horizonte12.mes_final)}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Sem dado suficiente para projetar a reserva ainda.
        </p>
      )}
    </div>
  );
}
