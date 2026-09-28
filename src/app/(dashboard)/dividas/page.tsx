"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Route } from "lucide-react";

import { DividaFormDialog } from "@/components/dividas/divida-form-dialog";
import { DividasTable } from "@/components/dividas/dividas-table";
import { QuitacaoAntecipadaDialog } from "@/components/dividas/quitacao-antecipada-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useDividas } from "@/hooks/use-dividas";
import type { DividaComStatus } from "@/lib/queries/dividas";
import { cn } from "@/lib/utils";

export default function DividasPage() {
  const { data, isLoading, isError } = useDividas();
  // Inativas e quitadas vivem em /arquivo (RF02, spec 028).
  const dividas = data?.filter((divida) => divida.ativo && !divida.quitada);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dividaEmEdicao, setDividaEmEdicao] = useState<DividaComStatus | null>(null);

  const [quitacaoDialogOpen, setQuitacaoDialogOpen] = useState(false);
  const [dividaParaQuitar, setDividaParaQuitar] = useState<DividaComStatus | null>(null);

  function abrirNova() {
    setDividaEmEdicao(null);
    setDialogOpen(true);
  }

  function abrirEdicao(divida: DividaComStatus) {
    setDividaEmEdicao(divida);
    setDialogOpen(true);
  }

  function abrirQuitacaoAntecipada(divida: DividaComStatus) {
    setDividaParaQuitar(divida);
    setQuitacaoDialogOpen(true);
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-[26px] font-semibold text-ink">Dívidas</h1>
        <div className="flex gap-2">
          <Link
            href="/dividas/estrategia"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <Route className="size-4" />
            Estratégia de pagamento
          </Link>
          <Button type="button" onClick={abrirNova}>
            <Plus className="size-4" />
            Nova dívida
          </Button>
        </div>
      </div>

      {isLoading && (
        <p className="text-sm text-ink-muted-text">Carregando dívidas...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as dívidas. Tente novamente.
        </p>
      )}

      {dividas && dividas.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhuma dívida ativa em aberto. Inativas e quitadas ficam no Arquivo.
        </p>
      )}

      {dividas && dividas.length > 0 && (
        <DividasTable
          dividas={dividas}
          onEditar={abrirEdicao}
          onQuitarAntecipadamente={abrirQuitacaoAntecipada}
        />
      )}

      <DividaFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        divida={dividaEmEdicao}
      />

      <QuitacaoAntecipadaDialog
        open={quitacaoDialogOpen}
        onOpenChange={setQuitacaoDialogOpen}
        divida={dividaParaQuitar}
      />
    </div>
  );
}
