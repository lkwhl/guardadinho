"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { FonteRendaFormDialog } from "@/components/fontes-renda/fonte-renda-form-dialog";
import { FontesRendaTable } from "@/components/fontes-renda/fontes-renda-table";
import { Button } from "@/components/ui/button";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import type { IncomeSource } from "@/lib/schemas/fonte-renda.schema";

export default function FontesRendaPage() {
  const { data, isLoading, isError } = useFontesRenda();
  // Inativas vivem em /arquivo (RF01, spec 028).
  const fontesRenda = data?.filter((fonte) => fonte.ativo);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [fonteEmEdicao, setFonteEmEdicao] = useState<IncomeSource | null>(null);

  function abrirNova() {
    setFonteEmEdicao(null);
    setDialogOpen(true);
  }

  function abrirEdicao(fonteRenda: IncomeSource) {
    setFonteEmEdicao(fonteRenda);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[26px] font-semibold text-ink">
          Fontes de renda
        </h1>
        <Button type="button" onClick={abrirNova}>
          <Plus className="size-4" />
          Nova fonte de renda
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-ink-muted-text">
          Carregando fontes de renda...
        </p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as fontes de renda. Tente novamente.
        </p>
      )}

      {fontesRenda && fontesRenda.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhuma fonte de renda ativa. As inativas ficam no Arquivo.
        </p>
      )}

      {fontesRenda && fontesRenda.length > 0 && (
        <FontesRendaTable fontesRenda={fontesRenda} onEditar={abrirEdicao} />
      )}

      <FonteRendaFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        fonteRenda={fonteEmEdicao}
      />
    </div>
  );
}
