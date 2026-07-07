"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { RegraFormDialog } from "@/components/regras/regra-form-dialog";
import { RegrasTable } from "@/components/regras/regras-table";
import { Button } from "@/components/ui/button";
import { useRegras } from "@/hooks/use-regras";
import type { RecurringRule } from "@/lib/schemas/regra.schema";

export default function RegrasPage() {
  const { data: regras, isLoading, isError } = useRegras();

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
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">
          Regras recorrentes
        </h1>
        <Button type="button" onClick={abrirNova}>
          <Plus className="size-4" />
          Nova regra
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground">Carregando regras...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as regras recorrentes. Tente novamente.
        </p>
      )}

      {regras && regras.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhuma regra recorrente cadastrada ainda.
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
