"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ComparacaoChart } from "@/components/simulador/comparacao-chart";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useCenarios, useComparacaoCenarios } from "@/hooks/use-simulador";

const OPCOES_HORIZONTE = [1, 2, 3, 5, 10];

export default function CompararCenariosPage() {
  const { data: cenarios, isLoading, isError } = useCenarios();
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
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <Link
          href="/simulador"
          className="mb-2 inline-flex items-center gap-1 text-sm text-ink-muted-text hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          Voltar ao Simulador
        </Link>
        <h1 className="font-serif text-[26px] font-semibold text-ink">Comparar cenários</h1>
      </div>

      {isLoading && <p className="text-sm text-ink-muted-text">Carregando cenários...</p>}
      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar os cenários. Tente novamente.
        </p>
      )}

      {cenarios && cenarios.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhum cenário criado ainda — crie ao menos um no Simulador para comparar.
        </p>
      )}

      {cenarios && cenarios.length > 0 && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <fieldset className="flex flex-wrap gap-3">
              <legend className="mb-2 w-full text-sm font-medium text-ink">
                Cenários a comparar
              </legend>
              {cenarios.map((cenario) => (
                <label
                  key={cenario.id}
                  className="flex min-h-11 items-center gap-2 rounded-[10px] border border-border bg-card-bg px-3 py-2 text-sm text-ink"
                >
                  <input
                    type="checkbox"
                    checked={selecionados.includes(cenario.id)}
                    onChange={() => alternarSelecao(cenario.id)}
                  />
                  {cenario.nome}
                </label>
              ))}
            </fieldset>

            <div className="space-y-2">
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
            </div>
          </div>

          {isFetching && <p className="text-sm text-ink-muted-text">Calculando comparação...</p>}

          <ComparacaoChart cenarios={comparacao ?? []} />
        </>
      )}
    </div>
  );
}
