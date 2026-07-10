"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { DividaFormDialog } from "@/components/dividas/divida-form-dialog";
import { DividasTable } from "@/components/dividas/dividas-table";
import { Button } from "@/components/ui/button";
import { useDividas } from "@/hooks/use-dividas";
import type { DividaComStatus } from "@/lib/queries/dividas";

export default function DividasPage() {
  const { data: dividas, isLoading, isError } = useDividas();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dividaEmEdicao, setDividaEmEdicao] = useState<DividaComStatus | null>(null);

  function abrirNova() {
    setDividaEmEdicao(null);
    setDialogOpen(true);
  }

  function abrirEdicao(divida: DividaComStatus) {
    setDividaEmEdicao(divida);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">Dívidas</h1>
        <Button type="button" onClick={abrirNova}>
          <Plus className="size-4" />
          Nova dívida
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground">Carregando dívidas...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as dívidas. Tente novamente.
        </p>
      )}

      {dividas && dividas.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhuma dívida cadastrada ainda.
        </p>
      )}

      {dividas && dividas.length > 0 && (
        <DividasTable dividas={dividas} onEditar={abrirEdicao} />
      )}

      <DividaFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        divida={dividaEmEdicao}
      />
    </div>
  );
}
