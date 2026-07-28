"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { AlteracaoForm } from "@/components/simulador/alteracao-form";
import { AlteracoesList, type AlteracaoLocal } from "@/components/simulador/alteracoes-list";
import { CenarioDespesasChart } from "@/components/simulador/cenario-despesas-chart";
import { CenarioSaldoChart } from "@/components/simulador/cenario-saldo-chart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useDividas } from "@/hooks/use-dividas";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import { useAtualizarCenario, useCenario, useProjecaoPreview } from "@/hooks/use-simulador";
import type { AlteracaoInput } from "@/lib/schemas/simulador.schema";

const OPCOES_HORIZONTE = [1, 2, 3, 5, 10];

function novoLocalId() {
  return Math.random().toString(36).slice(2);
}

function paraAlteracaoInput(alteracao: AlteracaoLocal): AlteracaoInput {
  if (alteracao.tipo === "nova_divida") {
    return {
      tipo: alteracao.tipo,
      mes_inicio: alteracao.mes_inicio,
      nome: alteracao.nome,
      valor_parcela: alteracao.valor_parcela,
      quantidade_parcelas: alteracao.quantidade_parcelas,
    };
  }
  if (alteracao.tipo === "quitacao_divida") {
    return {
      tipo: alteracao.tipo,
      mes_inicio: alteracao.mes_inicio,
      divida_id: alteracao.divida_id,
    };
  }
  if (alteracao.tipo === "informar_renda") {
    return {
      tipo: alteracao.tipo,
      mes_inicio: alteracao.mes_inicio,
      fonte_id: alteracao.fonte_id,
      valor: alteracao.valor,
    };
  }
  return {
    tipo: alteracao.tipo,
    mes_inicio: alteracao.mes_inicio,
    nome: alteracao.nome,
    tipo_transacao: alteracao.tipo_transacao,
    valor: alteracao.valor,
    recorrencia: alteracao.recorrencia,
    mes_fim: alteracao.mes_fim,
  };
}

export default function CenarioDetalhePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [anos, setAnos] = useState(1);
  const meses = anos * 12;

  const { data, isLoading, isError } = useCenario(id, meses);
  const atualizar = useAtualizarCenario();
  const { data: dividas } = useDividas();
  const { data: fontesRenda } = useFontesRenda();

  const nomesDividas = new Map((dividas ?? []).map((d) => [d.id, d.nome]));
  const nomesFontes = new Map((fontesRenda ?? []).map((f) => [f.id, f.nome]));

  const [nome, setNome] = useState("");
  const [alteracoesLocais, setAlteracoesLocais] = useState<AlteracaoLocal[]>([]);
  const cenarioIdSincronizado = useRef<string | null>(null);
  const ultimosAvisosExibidos = useRef<string>("");

  useEffect(() => {
    if (!data) return;
    if (cenarioIdSincronizado.current === data.cenario.id) return;

    setNome(data.cenario.nome);
    setAlteracoesLocais(
      data.alteracoes.map((alteracao) => ({ ...alteracao, localId: alteracao.id }))
    );
    cenarioIdSincronizado.current = data.cenario.id;
  }, [data]);

  const alteracoesInput = alteracoesLocais.map(paraAlteracaoInput);
  const preview = useProjecaoPreview(alteracoesInput, meses, !!data);

  useEffect(() => {
    const avisos = preview.data?.avisos ?? [];
    if (avisos.length === 0) return;
    const chave = avisos.join("|");
    if (ultimosAvisosExibidos.current === chave) return;

    ultimosAvisosExibidos.current = chave;
    avisos.forEach((aviso) => toast.warning(aviso));
  }, [preview.data]);

  function adicionarAlteracao(alteracao: AlteracaoInput) {
    setAlteracoesLocais((atual) => [...atual, { ...alteracao, localId: novoLocalId() }]);
  }

  function removerAlteracao(localId: string) {
    setAlteracoesLocais((atual) => atual.filter((a) => a.localId !== localId));
  }

  function salvar() {
    const alteracoes: AlteracaoInput[] = alteracoesLocais.map(paraAlteracaoInput);

    atualizar.mutate(
      { id, input: { nome, alteracoes } },
      {
        onSuccess: () => toast.success("Cenário salvo"),
        onError: (error) => toast.error(error.message),
      }
    );
  }

  if (isLoading) {
    return <p className="text-sm text-ink-muted-text">Carregando cenário...</p>;
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        Não foi possível carregar este cenário. Tente novamente.
      </p>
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
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-md flex-1 space-y-2">
            <Label htmlFor="cenario_nome">Nome do cenário</Label>
            <Input id="cenario_nome" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="horizonte">Horizonte</Label>
            <Select
              id="horizonte"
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
          <Button type="button" onClick={salvar} disabled={atualizar.isPending}>
            {atualizar.isPending ? "Salvando..." : "Salvar cenário"}
          </Button>
        </div>
      </div>

      {preview.data && preview.data.avisos.length > 0 && (
        <div className="space-y-1 rounded-[10px] bg-warn-soft-bg px-4 py-3 text-sm text-warn-soft-text">
          {preview.data.avisos.map((aviso) => (
            <p key={aviso}>{aviso}</p>
          ))}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-serif text-lg font-semibold text-ink">Alterações hipotéticas</h2>
        <AlteracaoForm onAdicionar={adicionarAlteracao} />
        <AlteracoesList
          alteracoes={alteracoesLocais}
          onRemover={removerAlteracao}
          nomesDividas={nomesDividas}
          nomesFontes={nomesFontes}
        />
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-serif text-lg font-semibold text-ink">
            Saldo projetado: real vs. cenário
          </h2>
          {preview.isFetching && (
            <span className="text-xs text-ink-muted-text">recalculando...</span>
          )}
        </div>
        {preview.data ? (
          <CenarioSaldoChart projecao={preview.data.projecao} />
        ) : (
          <p className="text-sm text-ink-muted-text">Calculando...</p>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-serif text-lg font-semibold text-ink">
            Despesas por dívida e por conta recorrente
          </h2>
          {preview.isFetching && (
            <span className="text-xs text-ink-muted-text">recalculando...</span>
          )}
        </div>
        {preview.data ? (
          <CenarioDespesasChart projecao={preview.data.projecao} />
        ) : (
          <p className="text-sm text-ink-muted-text">Calculando...</p>
        )}
      </section>
    </div>
  );
}
