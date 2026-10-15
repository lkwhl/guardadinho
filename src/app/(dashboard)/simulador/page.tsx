"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GitCompare, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { CenarioFormDialog } from "@/components/simulador/cenario-form-dialog";
import { AppBar, BotaoIcone } from "@/components/ui/app-bar";
import { Button, buttonVariants } from "@/components/ui/button";
import { BannerOffline, EsqueletoLista, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { Sheet, SheetCabecalho, SheetCorpo, SheetRodape } from "@/components/ui/sheet";
import { useCenarios, useExcluirCenario } from "@/hooks/use-simulador";
import { LIMITE_CENARIOS } from "@/lib/schemas/simulador.schema";
import { cn } from "@/lib/utils";

export default function SimuladorPage() {
  const router = useRouter();
  const { data: cenarios, isLoading, isError, refetch, dataUpdatedAt } = useCenarios();
  const excluir = useExcluirCenario();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<{ id: string; nome: string } | null>(null);

  const limiteAtingido = (cenarios?.length ?? 0) >= LIMITE_CENARIOS;

  function abrirCriacao() {
    if (limiteAtingido) {
      toast.error(
        `Limite de ${LIMITE_CENARIOS} cenários atingido. Exclua um cenário antes de criar outro.`
      );
      return;
    }
    setDialogOpen(true);
  }

  function confirmarExclusao() {
    if (!paraExcluir) return;
    excluir.mutate(paraExcluir.id, {
      onSuccess: () => {
        toast.success("Cenário excluído");
        setParaExcluir(null);
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <>
      <AppBar
        titulo="Simulador"
        acoes={
          <Link
            href="/simulador/comparar"
            aria-label="Comparar cenários"
            title="Comparar cenários"
            className="flex size-12 items-center justify-center rounded-full text-text-1 hover:bg-divider"
          >
            <GitCompare className="size-[22px]" />
          </Link>
        }
      />
      <div className="flex flex-1 flex-col gap-4 pb-6 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />
        <p className="text-body-m text-text-2">
          Monte cenários hipotéticos (até {LIMITE_CENARIOS}) para comparar o impacto de novas
          dívidas, quitações e outras alterações ao longo de até 10 anos.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={abrirCriacao}>
            <Plus className="size-[18px]" />
            Novo cenário
          </Button>
          <Link href="/simulador/comparar" className={cn(buttonVariants({ variant: "outline" }))}>
            <GitCompare className="size-[18px]" />
            Comparar cenários
          </Link>
        </div>

        {isLoading && <EsqueletoLista linhas={3} />}

        {isError && <EstadoErro conteudo="os cenários" onTentarDeNovo={() => void refetch()} />}

        {cenarios && cenarios.length === 0 && (
          <EstadoVazio
            tracejado
            titulo="Nenhum cenário ainda"
            descricao="Crie o primeiro para começar a simular."
          />
        )}

        {cenarios && cenarios.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {cenarios.map((cenario) => (
              <div
                key={cenario.id}
                className="flex items-center gap-1 rounded-[14px] border border-border bg-surface-card py-1 pl-4 pr-1"
              >
                <Link
                  href={`/simulador/${cenario.id}`}
                  className="flex min-h-14 min-w-0 flex-1 flex-col justify-center focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <span className="truncate text-body-l font-medium text-text-1">
                    {cenario.nome}
                  </span>
                  <span className="text-[13px] leading-[18px] text-text-3">
                    {cenario.quantidade_alteracoes}{" "}
                    {cenario.quantidade_alteracoes === 1 ? "alteração" : "alterações"}
                  </span>
                </Link>
                <BotaoIcone
                  rotulo={`Excluir ${cenario.nome}`}
                  onClick={() => setParaExcluir({ id: cenario.id, nome: cenario.nome })}
                  className="text-text-3 hover:text-negative"
                >
                  <Trash2 className="size-5" />
                </BotaoIcone>
              </div>
            ))}
          </div>
        )}
      </div>

      <CenarioFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCriado={(id) => router.push(`/simulador/${id}`)}
      />

      <Sheet
        open={paraExcluir !== null}
        onOpenChange={(aberto) => !aberto && setParaExcluir(null)}
      >
        <SheetCabecalho titulo="Excluir cenário?" />
        <SheetCorpo>
          <p className="text-body-l text-text-2">
            O cenário &quot;{paraExcluir?.nome}&quot; e as alterações dele serão apagados. Seus
            dados reais não mudam.
          </p>
        </SheetCorpo>
        <SheetRodape>
          <Button variant="outline" onClick={() => setParaExcluir(null)}>
            Cancelar
          </Button>
          <Button variant="perigo" carregando={excluir.isPending} onClick={confirmarExclusao}>
            Excluir
          </Button>
        </SheetRodape>
      </Sheet>
    </>
  );
}
