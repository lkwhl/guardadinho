"use client";

import { useMemo, useState } from "react";
import { Plus, TriangleAlert } from "lucide-react";

import { CategoriaFormDialog } from "@/components/categorias/categoria-form-dialog";
import { CategoriaSelect } from "@/components/categorias/categoria-select";
import { PREFIXO_PENDENTE } from "@/components/transacoes/sheets-lancamento";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { Segmentado } from "@/components/ui/segmentado";
import { deslocarMes } from "@/components/ui/seletor-mes";
import { Sheet, SheetCabecalho, SheetCorpo, SheetRodape, useSheet } from "@/components/ui/sheet";
import { LinhaSwitch } from "@/components/ui/switch";
import { TecladoNumerico } from "@/components/ui/teclado-numerico";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useCategorias } from "@/hooks/use-categorias";
import { useCriarAvulsa, useTransacoesPorMes } from "@/hooks/use-transacoes";
import { useValorCentavos } from "@/hooks/use-valor-centavos";
import { diaMes, formatarMoeda, partesMoeda } from "@/lib/formatacao";
import type { Categoria, SubtipoCategoria } from "@/lib/schemas/categoria.schema";
import {
  AvulsaInputSchema,
  DESCRICAO_MAX,
  type Transacao,
} from "@/lib/schemas/transacao.schema";
import { adicionarDias, cn, hojeSaoPaulo, mesAtualSaoPaulo } from "@/lib/utils";

export type ModoDespesa = "despesa" | "casa" | "aporte";

/** Chips visíveis antes de "Outra" (RF37). */
const MAX_CHIPS = 6;

const TITULO: Record<ModoDespesa, string> = {
  despesa: "Nova despesa",
  casa: "Despesa da casa",
  aporte: "Registrar aporte",
};

/** Casa: subtipo Casa (spec 036); aporte: subtipo Investimento (spec 037). */
const SUBTIPO: Record<ModoDespesa, SubtipoCategoria | undefined> = {
  despesa: undefined,
  casa: "casa",
  aporte: "investimento",
};

type Quando = "hoje" | "ontem" | "outra";

/** Categorias elegíveis, mais usadas no mês atual e anterior primeiro (RF37). */
function useCategoriasOrdenadas(subtipo: SubtipoCategoria | undefined) {
  const categorias = useCategorias();
  const mesAtual = mesAtualSaoPaulo();
  const doMes = useTransacoesPorMes(mesAtual);
  const doAnterior = useTransacoesPorMes(deslocarMes(mesAtual, -1));

  const ordenadas = useMemo(() => {
    const uso = new Map<string, number>();
    for (const t of [...(doMes.data ?? []), ...(doAnterior.data ?? [])]) {
      if (t.tipo === "despesa") uso.set(t.categoria_id, (uso.get(t.categoria_id) ?? 0) + 1);
    }
    return (categorias.data ?? [])
      .filter((c) => c.tipo === "despesa" && (!subtipo || c.subtipo === subtipo))
      .sort(
        (a, b) =>
          (uso.get(b.id) ?? 0) - (uso.get(a.id) ?? 0) || a.nome.localeCompare(b.nome, "pt-BR")
      );
  }, [categorias.data, doMes.data, doAnterior.data, subtipo]);

  return { ordenadas, carregando: categorias.isLoading };
}

function ConteudoDespesa({ modo }: { modo: ModoDespesa }) {
  const { fechar } = useSheet();
  const agendar = useAcaoDesfazivel();
  const subtipo = SUBTIPO[modo];
  const criar = useCriarAvulsa(subtipo);
  const { ordenadas, carregando } = useCategoriasOrdenadas(subtipo);

  const hoje = hojeSaoPaulo();
  const ontem = adicionarDias(hoje, -1);
  const { valor, digitar, apagar } = useValorCentavos(0);
  const [campo, setCampo] = useState<"valor" | "descricao" | "nenhum">("valor");
  const [descricao, setDescricao] = useState("");
  const [categoriaEscolhida, setCategoriaEscolhida] = useState("");
  const [mostrarTodas, setMostrarTodas] = useState(false);
  const [criandoCategoria, setCriandoCategoria] = useState(false);
  const [quando, setQuando] = useState<Quando>("hoje");
  const [outraData, setOutraData] = useState(hoje);
  const [paga, setPaga] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Aporte com uma só categoria de investimento já vem escolhido (protótipo).
  const categoriaId =
    categoriaEscolhida || (modo === "aporte" && ordenadas.length === 1 ? ordenadas[0].id : "");
  const chips = ordenadas.slice(0, MAX_CHIPS);
  const escolhidaForaDosChips =
    categoriaId && !chips.some((c) => c.id === categoriaId)
      ? ordenadas.find((c) => c.id === categoriaId)
      : undefined;
  const data = quando === "hoje" ? hoje : quando === "ontem" ? ontem : outraData;
  const podeSalvar = valor > 0 && !!categoriaId && !!data;
  const { inteiro, centavos } = partesMoeda(valor);

  function escolherCategoria(id: string) {
    setCategoriaEscolhida(id);
    setCampo("nenhum");
    setErro(null);
  }

  function salvar() {
    if (!podeSalvar) return;
    // A Casa sempre cria a pagar (spec 036); o aporte, já pago (spec 037).
    const pago = modo === "aporte" ? true : modo === "casa" ? false : paga;
    const parsed = AvulsaInputSchema.safeParse({
      categoria_id: categoriaId,
      data,
      valor,
      descricao: descricao.trim() || null,
      pago,
    });
    if (!parsed.success) {
      setErro(parsed.error.issues[0]?.message ?? "Confira os campos.");
      return;
    }

    const input = parsed.data;
    const otimista: Transacao = {
      id: `${PREFIXO_PENDENTE}${Date.now()}`,
      categoria_id: input.categoria_id,
      recurring_rule_id: null,
      income_source_id: null,
      divida_id: null,
      data: input.data,
      mes_referencia: input.data.slice(0, 7),
      valor: input.valor,
      valor_liquido: null,
      valor_projetado: null,
      tipo: "despesa",
      pago: input.pago,
      origem: "manual",
      fonte_tipo: null,
      descricao: input.descricao,
      created_at: new Date().toISOString(),
    };

    fechar();
    agendar({
      mensagem: modo === "aporte" ? "Aporte registrado" : "Despesa salva",
      chaves: [["transacoes"], ["projecao"]],
      aplicar: (queryClient) =>
        queryClient.setQueryData<Transacao[]>(
          ["transacoes", otimista.mes_referencia],
          (lista) => (lista ? [...lista, otimista] : lista)
        ),
      executar: () => criar.mutateAsync(input),
      mensagemErro: "Não deu para salvar. Tente de novo.",
    });
  }

  const botaoSalvarTopo = (
    <Button variant="texto" size="sm" className="mr-1" disabled={!podeSalvar} onClick={salvar}>
      Salvar
    </Button>
  );

  return (
    <>
      <SheetCabecalho
        variante="cheia"
        titulo={TITULO[modo]}
        acao={botaoSalvarTopo}
        className="border-b border-divider"
      />
      <SheetCorpo className="flex flex-col gap-4 pt-4">
        <button
          type="button"
          aria-label={`Valor: ${formatarMoeda(valor)}. Toque para digitar`}
          onClick={() => {
            setCampo("valor");
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
          }}
          className={cn(
            "flex flex-col items-center gap-0.5 rounded-[14px] bg-surface-field p-3 text-text-1",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
            campo === "valor" ? "border-2 border-focus p-[11px]" : "border border-border"
          )}
        >
          <span className="text-[13px] leading-[18px] text-text-3">Valor</span>
          <span aria-live="polite" className="valor flex items-baseline gap-1.5 font-serif font-semibold">
            <span className="text-[20px] leading-[44px] text-text-2">R$</span>
            <span className="text-[36px] leading-[44px]">
              {inteiro.replace(/^R\$\s?/, "")}
              {centavos}
            </span>
          </span>
        </button>

        <Campo>
          <Label htmlFor="despesa_descricao">Descrição (opcional)</Label>
          <Input
            id="despesa_descricao"
            value={descricao}
            maxLength={DESCRICAO_MAX}
            placeholder="Ex.: conserto da geladeira"
            onChange={(event) => setDescricao(event.target.value)}
            onFocus={() => setCampo("descricao")}
            onBlur={() => setCampo((atual) => (atual === "descricao" ? "nenhum" : atual))}
          />
        </Campo>

        <div className="flex flex-col gap-2">
          <span className="text-[13px] leading-4 font-medium text-text-2">Categoria</span>
          {!carregando && ordenadas.length === 0 ? (
            <div className="flex flex-col gap-3 rounded-[14px] bg-caution-bg p-3.5">
              <p className="flex gap-2 text-body-m text-caution">
                <TriangleAlert className="size-[18px] shrink-0" />
                {modo === "casa"
                  ? "Você ainda não tem categorias da Casa."
                  : modo === "aporte"
                    ? "Você ainda não tem categorias de investimento."
                    : "Você ainda não tem categorias de despesa."}
              </p>
              <Button variant="tonal" onClick={() => setCriandoCategoria(true)}>
                <Plus className="size-[18px]" />
                Criar categoria
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {chips.map((categoria: Categoria) => (
                <Chip
                  key={categoria.id}
                  ativo={categoria.id === categoriaId}
                  onClick={() => escolherCategoria(categoria.id)}
                  className="h-10"
                >
                  {categoria.nome}
                </Chip>
              ))}
              <Chip
                ativo={!!escolhidaForaDosChips}
                onClick={() => {
                  setMostrarTodas(true);
                  setCampo("nenhum");
                }}
                className="h-10"
              >
                {escolhidaForaDosChips ? escolhidaForaDosChips.nome : "Outra"}
              </Chip>
            </div>
          )}
          {mostrarTodas && (
            <CategoriaSelect
              id="despesa_categoria"
              tipo="despesa"
              subtipo={subtipo}
              value={categoriaId}
              onChange={escolherCategoria}
            />
          )}
        </div>

        <div className="flex flex-col gap-3">
          <Segmentado
            rotulo="Data"
            opcoes={[
              { valor: "hoje", rotulo: `Hoje, ${diaMes(hoje)}` },
              { valor: "ontem", rotulo: "Ontem" },
              { valor: "outra", rotulo: "Outra data" },
            ]}
            valor={quando}
            onChange={(novo: Quando) => {
              setQuando(novo);
              setCampo("nenhum");
            }}
          />
          {quando === "outra" && (
            <Campo>
              <Label htmlFor="despesa_data">Data</Label>
              <DateInput id="despesa_data" value={outraData} onChange={setOutraData} />
            </Campo>
          )}
          {modo === "despesa" && (
            <LinhaSwitch titulo="Já paga" checked={paga} onCheckedChange={setPaga} />
          )}
        </div>
        <ErroCampo>{erro}</ErroCampo>
      </SheetCorpo>

      {campo === "valor" && (
        <TecladoNumerico
          onDigitar={digitar}
          onApagar={apagar}
          className="shrink-0 border-t border-divider px-5 pb-1 pt-2 [&>button]:h-12"
        />
      )}
      <SheetRodape className="pb-3 pt-2.5">
        <Button size="lg" disabled={!podeSalvar} onClick={salvar}>
          {valor > 0 ? `Salvar ${formatarMoeda(valor)}` : "Salvar"}
        </Button>
      </SheetRodape>

      <CategoriaFormDialog
        open={criandoCategoria}
        onOpenChange={setCriandoCategoria}
        tipoInicial="despesa"
        subtipoInicial={subtipo}
        onSaved={(categoria) => {
          if (categoria.tipo === "despesa" && (!subtipo || categoria.subtipo === subtipo)) {
            escolherCategoria(categoria.id);
          }
        }}
      />
    </>
  );
}

/**
 * Lançamento rápido de despesa avulsa, despesa da casa ou aporte (spec 038,
 * RF36–RF39): tela cheia, valor no teclado próprio, categoria em chips e
 * data em segmentado; o botão fica preso acima do teclado.
 */
export function SheetDespesa({
  open,
  onOpenChange,
  modo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modo: ModoDespesa;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} tamanho="cheia">
      <ConteudoDespesa key={modo} modo={modo} />
    </Sheet>
  );
}
