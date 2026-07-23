"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { HistoricoTributarioTable } from "@/components/configuracao-tributaria/historico-tributario-table";
import { PjTaxConfigFormDialog } from "@/components/configuracao-tributaria/pj-tax-config-form-dialog";
import { Button } from "@/components/ui/button";
import {
  useExcluirVigenciaAtual,
  usePjTaxConfig,
} from "@/hooks/use-pj-tax-config";
import { formatarDataIso } from "@/lib/utils";

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 2,
});

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export default function ConfiguracaoTributariaPage() {
  const { data, isLoading, isError } = usePjTaxConfig();
  const excluir = useExcluirVigenciaAtual();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogModo, setDialogModo] = useState<"nova" | "editar">("nova");

  const atual = data?.atual ?? null;
  const historico = data?.historico ?? [];

  function abrirNovaVigencia() {
    setDialogModo("nova");
    setDialogOpen(true);
  }

  function abrirEdicao() {
    setDialogModo("editar");
    setDialogOpen(true);
  }

  function handleExcluir() {
    if (
      !window.confirm(
        "Excluir a vigência atual? A vigência anterior (se houver) volta a valer."
      )
    )
      return;

    excluir.mutate(undefined, {
      onSuccess: () => toast.success("Vigência atual excluída"),
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-[26px] font-semibold text-ink">
          Configuração tributária
        </h1>
        {data && (
          <Button type="button" onClick={abrirNovaVigencia}>
            {atual ? "Atualizar configuração" : "Configurar tributação"}
          </Button>
        )}
      </div>

      {isLoading && (
        <p className="text-sm text-ink-muted-text">Carregando...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar a configuração tributária. Tente novamente.
        </p>
      )}

      {data && !atual && (
        <p className="text-sm text-ink-muted-text">
          Nenhuma vigência tributária configurada ainda.
        </p>
      )}

      {atual && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-muted-text">
              Vigente desde {formatarDataIso(atual.vigencia_inicio)}
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={abrirEdicao}
                aria-label="Editar vigência atual"
                className="rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                onClick={handleExcluir}
                aria-label="Excluir vigência atual"
                disabled={excluir.isPending}
                className="rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 min-[560px]:grid-cols-3">
            <div className="rounded-[14px] bg-primary px-5 py-5">
              <p className="mb-2 text-xs text-nav-inactive">Pró-labore vigente</p>
              <p className="font-serif text-2xl font-semibold text-primary-foreground">
                {formatterMoeda.format(atual.valor_prolabore)}
              </p>
            </div>
            <div className="rounded-[14px] border border-border bg-card-bg px-5 py-5">
              <p className="mb-2 text-xs text-ink-muted-text">INSS</p>
              <p className="font-serif text-2xl font-semibold text-ink">
                {formatterPercentual.format(atual.inss_percentual)}
              </p>
            </div>
            <div className="rounded-[14px] border border-border bg-card-bg px-5 py-5">
              <p className="mb-2 text-xs text-ink-muted-text">Simples Nacional</p>
              <p className="font-serif text-2xl font-semibold text-ink">
                {formatterPercentual.format(atual.simples_percentual)}
              </p>
            </div>
          </div>
        </div>
      )}

      {historico.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-ink-muted-text">
            Histórico de vigências
          </h2>
          <HistoricoTributarioTable historico={historico} />
        </div>
      )}

      <PjTaxConfigFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        modo={dialogModo}
        exigeVigenciaInicio={!atual}
        vigenciaAtual={atual}
      />
    </div>
  );
}
