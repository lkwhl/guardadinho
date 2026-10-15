"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ComparacaoChart } from "@/components/simulador/comparacao-chart";
import { AppBar } from "@/components/ui/app-bar";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { BannerOffline, EsqueletoLista, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { Campo, Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useCenarios, useComparacaoCenarios } from "@/hooks/use-simulador";

const OPCOES_HORIZONTE = [1, 2, 3, 5, 10];

export default function CompararCenariosPage() {
  const { data: cenarios, isLoading, isError, refetch, dataUpdatedAt } = useCenarios();
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [anos, setAnos] = useState(1);
  const meses = anos * 12;

  const { data: comparacao, isFetching } = useComparacaoCenarios(selecionados, meses);

  function alternarSelecao(id: string) {
    setSelecionados((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]
    );
  }

  return (
    <>
      <AppBar
        titulo="Comparar cenários"
        inicio={
          <Link
            href="/simulador"
            aria-label="Voltar ao Simulador"
            title="Voltar ao Simulador"
            className="flex size-12 shrink-0 items-center justify-center rounded-full text-text-1 hover:bg-divider"
          >
            <ArrowLeft className="size-[22px]" />
          </Link>
        }
      />
      <div className="flex flex-1 flex-col gap-4 pb-6 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />

        {isLoading && <EsqueletoLista linhas={3} />}
        {isError && <EstadoErro conteudo="os cenários" onTentarDeNovo={() => void refetch()} />}

        {cenarios && cenarios.length === 0 && (
          <EstadoVazio
            tracejado
            titulo="Nenhum cenário ainda"
            descricao="Crie ao menos um cenário no Simulador para comparar."
          />
        )}

        {cenarios && cenarios.length > 0 && (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-body-m font-semibold text-text-2">
                Cenários a comparar
              </legend>
              <div className="flex flex-wrap gap-2">
                {cenarios.map((cenario) => (
                  <Chip
                    key={cenario.id}
                    ativo={selecionados.includes(cenario.id)}
                    onClick={() => alternarSelecao(cenario.id)}
                  >
                    {cenario.nome}
                  </Chip>
                ))}
              </div>
            </fieldset>

            <Campo className="max-w-40">
              <Label htmlFor="horizonte_comparacao">Horizonte</Label>
              <Select
                id="horizonte_comparacao"
                value={anos}
                onChange={(e) => setAnos(Number(e.target.value))}
              >
                {OPCOES_HORIZONTE.map((valor) => (
                  <option key={valor} value={valor}>
                    {valor} {valor === 1 ? "ano" : "anos"}
                  </option>
                ))}
              </Select>
            </Campo>

            <Card className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-title-s font-semibold text-text-1">Saldo projetado</h2>
                {isFetching && <span className="text-caption text-text-3">calculando…</span>}
              </div>
              <ComparacaoChart cenarios={comparacao ?? []} />
            </Card>
          </>
        )}
      </div>
    </>
  );
}
