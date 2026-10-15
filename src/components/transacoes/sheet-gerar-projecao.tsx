"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Info } from "lucide-react";
import { toast } from "sonner";

import { CategoriaSelect } from "@/components/categorias/categoria-select";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { Segmentado } from "@/components/ui/segmentado";
import { Sheet, SheetCabecalho, SheetCorpo, SheetRodape, useSheet } from "@/components/ui/sheet";
import { LinhaSwitch } from "@/components/ui/switch";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useResumoDashboard } from "@/hooks/use-dashboard";
import { useGerarProjecao } from "@/hooks/use-projecao";
import { capitalizar, mesAnoCompleto, mesAnoCurto, mesCurto } from "@/lib/formatacao";
import {
  MaterializarProjecaoInputSchema,
  type Cenario,
} from "@/lib/schemas/projecao.schema";
import { cn, gerarMesesReferencia, mesAtualSaoPaulo } from "@/lib/utils";

/** Meses oferecidos em "A partir de" (protótipo `sh.gerar`). */
const MESES_FAIXA = 15;

const QUANTIDADES = ["1", "3", "6", "12"] as const;
type Quantidade = (typeof QUANTIDADES)[number];

type TipoCenario = NonNullable<Cenario["tipo"]>;

const TIPOS_CENARIO: { valor: TipoCenario; rotulo: string }[] = [
  { valor: "nota_fiscal", rotulo: "PJ" },
  { valor: "mei", rotulo: "MEI" },
  { valor: "clt", rotulo: "CLT" },
  { valor: "outro", rotulo: "Outros" },
];

function ConteudoGerar({ mesInicial }: { mesInicial?: string }) {
  const { fechar } = useSheet();
  const agendar = useAcaoDesfazivel();
  const gerar = useGerarProjecao();
  const { data: resumo } = useResumoDashboard();
  const faixaRef = useRef<HTMLDivElement>(null);

  const [quantidade, setQuantidade] = useState<Quantidade>("3");
  const [inicioEscolhido, setInicioEscolhido] = useState<string | null>(null);
  const [simular, setSimular] = useState(false);
  const [tipo, setTipo] = useState<TipoCenario>("nota_fiscal");
  const [valorCenario, setValorCenario] = useState<number | null>(null);
  const [categoriaCenario, setCategoriaCenario] = useState("");
  const [erros, setErros] = useState<{ valor?: string; categoria?: string; geral?: string }>({});

  const faixa = useMemo(() => gerarMesesReferencia(mesAtualSaoPaulo(), MESES_FAIXA), []);

  // Projetado = mês atual/futuro do resumo com algum lançamento (spec 033).
  const projetados = useMemo(
    () =>
      new Set(
        resumo?.meses
          .filter((m) => m.periodo !== "passado" && !m.sem_dados)
          .map((m) => m.mes_referencia) ?? []
      ),
    [resumo]
  );

  // Início padrão: mês seguinte ao último projetado, ou o mês escolhido (RF34).
  const inicioPadrao = useMemo(() => {
    if (mesInicial && faixa.includes(mesInicial)) return mesInicial;
    const ultimo = faixa.findLastIndex((mes) => projetados.has(mes));
    return faixa[Math.min(ultimo + 1, faixa.length - 1)];
  }, [mesInicial, faixa, projetados]);

  const inicio = inicioEscolhido ?? inicioPadrao;
  const meses = Number(quantidade);
  const intervalo = gerarMesesReferencia(inicio, meses);
  const fim = intervalo[intervalo.length - 1];
  const jaProjetados = intervalo.filter((mes) => projetados.has(mes)).length;

  useEffect(() => {
    const faixaEl = faixaRef.current;
    const selecionado = faixaEl?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!faixaEl || !selecionado) return;
    faixaEl.scrollLeft = selecionado.offsetLeft - faixaEl.clientWidth / 2 + selecionado.clientWidth / 2;
  }, [inicioPadrao]);

  function gerarProjecao() {
    const ehPj = tipo === "nota_fiscal";
    const parsed = MaterializarProjecaoInputSchema.safeParse({
      meses,
      mes_inicial: inicio,
      cenario: simular
        ? {
            tipo,
            categoria_id: categoriaCenario,
            valor_bruto: ehPj ? valorCenario : undefined,
            valor_liquido: ehPj ? undefined : valorCenario,
          }
        : null,
    });

    if (!parsed.success) {
      const novos: typeof erros = {};
      for (const issue of parsed.error.issues) {
        const campo = issue.path.at(-1);
        if (campo === "valor_bruto" || campo === "valor_liquido") novos.valor ??= issue.message;
        else if (campo === "categoria_id") novos.categoria ??= issue.message;
        else novos.geral ??= issue.message;
      }
      setErros(novos);
      return;
    }

    const periodo = `${mesAnoCurto(inicio)} a ${mesAnoCurto(fim)}`;
    fechar();
    agendar({
      mensagem: `Gerando projeção de ${periodo}`,
      chaves: [["transacoes"], ["projecao"]],
      executar: () => gerar.mutateAsync(parsed.data),
      // RF28: resultado e avisos de variáveis puladas só após o envio (ADR-004).
      aoConcluir: (resultado) => {
        const criadas = resultado.transacoes_criadas;
        if (criadas > 0) {
          toast.success(
            `${criadas} ${criadas === 1 ? "lançamento gerado" : "lançamentos gerados"} · ${periodo}`
          );
        } else {
          toast.success("Esses meses já estavam projetados");
        }
        resultado.avisos.forEach((aviso) => toast.warning(aviso));
      },
      mensagemErro: "Não deu para gerar a projeção. Tente de novo.",
    });
  }

  return (
    <>
      <SheetCabecalho titulo="Gerar projeção" />
      <SheetCorpo className="flex flex-col gap-[18px] pb-3">
        <p className="text-body-m text-text-2 text-pretty">
          Cria os lançamentos previstos de contas, dívidas e rendas ativas. Meses já projetados
          não são duplicados.
        </p>

        <div className="flex flex-col gap-2">
          <span className="text-[13px] leading-4 font-medium text-text-2">Quantos meses</span>
          <Segmentado
            rotulo="Quantos meses"
            opcoes={QUANTIDADES.map((q) => ({ valor: q, rotulo: q }))}
            valor={quantidade}
            onChange={setQuantidade}
            className="[&>button]:h-11 [&>button]:text-body-l"
          />
        </div>

        <div className="flex flex-col gap-2">
          <span id="gerar-inicio" className="text-[13px] leading-4 font-medium text-text-2">
            A partir de
          </span>
          <div
            ref={faixaRef}
            role="radiogroup"
            aria-labelledby="gerar-inicio"
            className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 pt-0.5 [scrollbar-width:none]"
          >
            {faixa.map((mes) => {
              const ativo = mes === inicio;
              const projetado = projetados.has(mes);
              return (
                <button
                  key={mes}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  aria-label={`${mesAnoCompleto(mes)}${projetado ? ", já projetado" : ""}`}
                  onClick={() => setInicioEscolhido(mes)}
                  className={cn(
                    "relative flex size-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-[14px] border transition-colors duration-[200ms]",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                    ativo
                      ? "border-action bg-action text-action-text"
                      : "border-border bg-surface-card text-text-1"
                  )}
                >
                  <span className="text-[15px] leading-5 font-semibold">
                    {capitalizar(mesCurto(mes))}
                  </span>
                  <span className="text-caption leading-[14px] opacity-80">{mes.slice(0, 4)}</span>
                  {projetado && (
                    <span
                      aria-hidden
                      className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-accent"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <span className="text-[13px] leading-[18px] text-text-3">
            De {mesAnoCompleto(inicio)} a {mesAnoCompleto(fim)}
            {jaProjetados > 0 &&
              ` · ${jaProjetados} ${jaProjetados === 1 ? "mês já projetado será ignorado" : "meses já projetados serão ignorados"}`}
            . ● = já projetado.
          </span>
        </div>

        <LinhaSwitch
          titulo="Simular salário desejado"
          descricao="Substitui as fontes de renda só nesta geração"
          checked={simular}
          onCheckedChange={setSimular}
          className="min-h-[60px] rounded-[14px] border border-border bg-surface-card px-3.5"
        />

        {simular && (
          <div className="flex flex-col gap-3">
            <Segmentado
              rotulo="Tipo de renda"
              opcoes={TIPOS_CENARIO}
              valor={tipo}
              onChange={(novo) => {
                setTipo(novo);
                setErros((atual) => ({ ...atual, valor: undefined }));
              }}
            />
            <Campo>
              <Label htmlFor="cenario_valor">
                {tipo === "nota_fiscal" ? "Valor total da nota" : "Valor líquido"}
              </Label>
              <CurrencyInput
                id="cenario_valor"
                aria-invalid={!!erros.valor}
                value={valorCenario}
                onChange={(valor) => {
                  setValorCenario(valor);
                  setErros((atual) => ({ ...atual, valor: undefined }));
                }}
              />
              <ErroCampo>{erros.valor}</ErroCampo>
            </Campo>
            <Campo>
              <Label htmlFor="cenario_categoria">Categoria da receita</Label>
              <CategoriaSelect
                id="cenario_categoria"
                tipo="receita"
                aria-invalid={!!erros.categoria}
                value={categoriaCenario}
                onChange={(categoria) => {
                  setCategoriaCenario(categoria);
                  setErros((atual) => ({ ...atual, categoria: undefined }));
                }}
              />
              <ErroCampo>{erros.categoria}</ErroCampo>
            </Campo>
          </div>
        )}

        <div className="flex gap-2.5 rounded-[12px] bg-info-bg px-3.5 py-3 text-[13px] leading-[18px] text-info">
          <Info className="size-[18px] shrink-0" />
          <span>Contas variáveis sem histórico são puladas e você recebe um aviso.</span>
        </div>
        <ErroCampo>{erros.geral}</ErroCampo>
      </SheetCorpo>
      <SheetRodape>
        <Button size="lg" onClick={gerarProjecao}>
          Gerar {meses} {meses === 1 ? "mês" : "meses"}
        </Button>
      </SheetRodape>
    </>
  );
}

/** Sheet "Gerar projeção" com simulação de salário (spec 038, RF34/RF35, RF28). */
export function SheetGerarProjecao({
  open,
  onOpenChange,
  mesInicial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mesInicial?: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <ConteudoGerar key={mesInicial ?? "padrao"} mesInicial={mesInicial} />
    </Sheet>
  );
}
