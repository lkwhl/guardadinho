"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GitCompare, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { CenarioFormDialog } from "@/components/simulador/cenario-form-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCenarios, useExcluirCenario } from "@/hooks/use-simulador";
import { LIMITE_CENARIOS } from "@/lib/schemas/simulador.schema";
import { cn } from "@/lib/utils";

export default function SimuladorPage() {
  const router = useRouter();
  const { data: cenarios, isLoading, isError } = useCenarios();
  const excluir = useExcluirCenario();

  const [dialogOpen, setDialogOpen] = useState(false);

  const limiteAtingido = (cenarios?.length ?? 0) >= LIMITE_CENARIOS;

  function abrirCriacao() {
    if (limiteAtingido) {
      toast.error(
        `Limite de ${LIMITE_CENARIOS} cenários atingido — exclua algum cenário existente antes de criar um novo.`
      );
      return;
    }
    setDialogOpen(true);
  }

  function excluirCenario(id: string, nome: string) {
    if (!window.confirm(`Excluir o cenário "${nome}"?`)) return;
    excluir.mutate(id, {
      onSuccess: () => toast.success("Cenário excluído"),
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-[26px] font-semibold text-ink">Simulador</h1>
          <p className="text-sm text-ink-muted-text">
            Monte cenários hipotéticos (até {LIMITE_CENARIOS}) para comparar o impacto de
            novas dívidas, quitações e outras alterações ao longo de até 10 anos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/simulador/comparar"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <GitCompare className="size-4" />
            Comparar cenários
          </Link>
          <Button type="button" onClick={abrirCriacao}>
            <Plus className="size-4" />
            Novo cenário
          </Button>
        </div>
      </div>

      {isLoading && <p className="text-sm text-ink-muted-text">Carregando cenários...</p>}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar os cenários. Tente novamente.
        </p>
      )}

      {cenarios && cenarios.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhum cenário criado ainda. Crie o primeiro para começar a simular.
        </p>
      )}

      {cenarios && cenarios.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cenarios.map((cenario) => (
            <div
              key={cenario.id}
              className="flex flex-col gap-3 rounded-[10px] border border-border bg-card-bg p-4"
            >
              <div>
                <Link
                  href={`/simulador/${cenario.id}`}
                  className="font-medium text-ink hover:underline"
                >
                  {cenario.nome}
                </Link>
                <p className="text-xs text-ink-muted-text">
                  {cenario.quantidade_alteracoes} alteração(ões)
                </p>
              </div>
              <div className="flex items-center justify-between">
                <Link
                  href={`/simulador/${cenario.id}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  Abrir
                </Link>
                <button
                  type="button"
                  aria-label={`Excluir ${cenario.nome}`}
                  onClick={() => excluirCenario(cenario.id, cenario.nome)}
                  className="alvo-toque rounded-[6px] p-2 text-ink-muted hover:bg-muted hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CenarioFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCriado={(id) => router.push(`/simulador/${id}`)}
      />
    </div>
  );
}
