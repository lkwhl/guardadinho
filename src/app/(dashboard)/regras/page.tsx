"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { RegraFormDialog } from "@/components/regras/regra-form-dialog";
import { RegrasTable } from "@/components/regras/regras-table";
import { Button } from "@/components/ui/button";
import { useRegras } from "@/hooks/use-regras";
import type { RecurringRule } from "@/lib/schemas/regra.schema";

export default function RegrasPage() {
  const { data, isLoading, isError } = useRegras();
  // Inativas vivem em /arquivo (RF01, spec 028).
  const regras = data?.filter((regra) => regra.ativo);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [regraEmEdicao, setRegraEmEdicao] = useState<RecurringRule | null>(null);

  function abrirNova() {
    setRegraEmEdicao(null);
    setDialogOpen(true);
  }

  function abrirEdicao(regra: RecurringRule) {
    setRegraEmEdicao(regra);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[26px] font-semibold text-ink">
          Regras recorrentes
        </h1>
        <Button type="button" onClick={abrirNova}>
          <Plus className="size-4" />
          Nova regra
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-ink-muted-text">Carregando regras...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as regras recorrentes. Tente novamente.
        </p>
      )}

      {regras && regras.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhuma regra recorrente ativa. As inativas ficam no Arquivo.
        </p>
      )}

      {regras && regras.length > 0 && (
        <RegrasTable regras={regras} onEditar={abrirEdicao} />
      )}

      <RegraFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        regra={regraEmEdicao}
      />
    </div>
  );
}
