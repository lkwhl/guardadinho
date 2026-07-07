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
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">
          Configuração tributária
        </h1>
        {data && (
          <Button type="button" onClick={abrirNovaVigencia}>
            {atual ? "Atualizar configuração" : "Configurar tributação"}
          </Button>
        )}
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar a configuração tributária. Tente novamente.
        </p>
      )}

      {data && !atual && (
        <p className="text-sm text-muted-foreground">
          Nenhuma vigência tributária configurada ainda.
        </p>
      )}

      {atual && (
        <div className="rounded-md border border-border p-4">
          <div className="flex items-start justify-between">
            <p className="text-sm text-muted-foreground">
              Vigente desde {formatarDataIso(atual.vigencia_inicio)}
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={abrirEdicao}
                aria-label="Editar vigência atual"
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                onClick={handleExcluir}
                aria-label="Excluir vigência atual"
                disabled={excluir.isPending}
                className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Pró-labore</p>
              <p className="text-lg font-semibold text-foreground">
                {formatterMoeda.format(atual.valor_prolabore)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">INSS</p>
              <p className="text-lg font-semibold text-foreground">
                {formatterPercentual.format(atual.inss_percentual)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Simples Nacional</p>
              <p className="text-lg font-semibold text-foreground">
                {formatterPercentual.format(atual.simples_percentual)}
              </p>
            </div>
          </div>
        </div>
      )}

      {historico.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">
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
