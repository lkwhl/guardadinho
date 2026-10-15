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
import { AppBar } from "@/components/ui/app-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BannerOffline, Esqueleto, EsqueletoLista, EstadoErro } from "@/components/ui/estados";
import { Input } from "@/components/ui/input";
import { Campo, Label } from "@/components/ui/label";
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

function VoltarSimulador() {
  return (
    <Link
      href="/simulador"
      aria-label="Voltar ao Simulador"
      title="Voltar ao Simulador"
      className="flex size-12 shrink-0 items-center justify-center rounded-full text-text-1 hover:bg-divider"
    >
      <ArrowLeft className="size-[22px]" />
    </Link>
  );
}

export default function CenarioDetalhePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [anos, setAnos] = useState(1);
  const meses = anos * 12;

  const { data, isLoading, isError, refetch, dataUpdatedAt } = useCenario(id, meses);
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
    return (
      <>
        <AppBar titulo="Cenário" inicio={<VoltarSimulador />} />
        <EsqueletoLista linhas={3} />
      </>
    );
  }

  if (isError || !data) {
    return (
      <>
        <AppBar titulo="Cenário" inicio={<VoltarSimulador />} />
        <EstadoErro conteudo="este cenário" onTentarDeNovo={() => void refetch()} />
      </>
    );
  }

  return (
    <>
      <AppBar
        titulo={nome || "Cenário"}
        inicio={<VoltarSimulador />}
        acoes={
          <Button
            type="button"
            variant="texto"
            onClick={salvar}
            carregando={atualizar.isPending}
            className="px-3"
          >
            Salvar
          </Button>
        }
      />
      <div className="flex flex-1 flex-col gap-6 pb-6 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />
        <div className="flex flex-wrap items-end gap-4">
          <Campo className="min-w-0 flex-1 basis-56">
            <Label htmlFor="cenario_nome">Nome do cenário</Label>
            <Input id="cenario_nome" value={nome} onChange={(e) => setNome(e.target.value)} />
          </Campo>
          <Campo className="basis-32">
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
          </Campo>
        </div>

        {preview.data && preview.data.avisos.length > 0 && (
          <div className="space-y-1 rounded-[14px] bg-caution-bg px-4 py-3 text-body-m text-caution">
            {preview.data.avisos.map((aviso) => (
              <p key={aviso}>{aviso}</p>
            ))}
          </div>
        )}

        <section className="space-y-3">
          <h2 className="text-title-s font-semibold text-text-1">Alterações hipotéticas</h2>
          <AlteracaoForm onAdicionar={adicionarAlteracao} />
          <AlteracoesList
            alteracoes={alteracoesLocais}
            onRemover={removerAlteracao}
            nomesDividas={nomesDividas}
            nomesFontes={nomesFontes}
          />
        </section>

        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-title-s font-semibold text-text-1">
              Saldo projetado: real vs. cenário
            </h2>
            {preview.isFetching && <span className="text-caption text-text-3">recalculando…</span>}
          </div>
          {preview.data ? (
            <CenarioSaldoChart projecao={preview.data.projecao} />
          ) : (
            <Esqueleto className="h-[260px]" />
          )}
        </Card>

        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-title-s font-semibold text-text-1">
              Despesas por dívida e por conta recorrente
            </h2>
            {preview.isFetching && <span className="text-caption text-text-3">recalculando…</span>}
          </div>
          {preview.data ? (
            <CenarioDespesasChart projecao={preview.data.projecao} />
          ) : (
            <Esqueleto className="h-[260px]" />
          )}
        </Card>

        <Button type="button" size="lg" onClick={salvar} carregando={atualizar.isPending}>
          Salvar cenário
        </Button>
      </div>
    </>
  );
}
