"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useDividas } from "@/hooks/use-dividas";
import { useFontesRenda } from "@/hooks/use-fontes-renda";
import { AlteracaoInputSchema, type AlteracaoInput } from "@/lib/schemas/simulador.schema";
import { mesAtualSaoPaulo } from "@/lib/utils";

interface AlteracaoFormProps {
  onAdicionar: (alteracao: AlteracaoInput) => void;
}

type Tipo = AlteracaoInput["tipo"];

const TIPO_LABEL: Record<Tipo, string> = {
  nova_divida: "Nova dívida hipotética",
  quitacao_divida: "Quitação de dívida real",
  informar_renda: "Informar renda de uma fonte",
  item_generico: "Outra receita ou despesa",
};

/**
 * Formulário de adição de uma alteração hipotética ao cenário (RF03-RF05):
 * campos condicionais por tipo, validados com o mesmo schema do Route
 * Handler antes de entrar na lista local (ADR desta spec: `PATCH` substitui
 * a lista inteira, então a validação real acontece ao salvar).
 */
export function AlteracaoForm({ onAdicionar }: AlteracaoFormProps) {
  const { data: dividas } = useDividas();
  const dividasAtivas = (dividas ?? []).filter((d) => d.ativo && !d.quitada);

  const { data: fontesRenda } = useFontesRenda();
  const fontesAtivas = (fontesRenda ?? []).filter((f) => f.ativo);

  const mesAtual = mesAtualSaoPaulo();

  const [tipo, setTipo] = useState<Tipo>("nova_divida");
  const [mesInicio, setMesInicio] = useState(mesAtual);
  const [nome, setNome] = useState("");
  const [valorParcela, setValorParcela] = useState<number | null>(null);
  const [quantidadeParcelas, setQuantidadeParcelas] = useState(12);
  const [dividaId, setDividaId] = useState("");
  const [fonteId, setFonteId] = useState("");
  const [tipoTransacao, setTipoTransacao] = useState<"receita" | "despesa">("despesa");
  const [valor, setValor] = useState<number | null>(null);
  const [recorrencia, setRecorrencia] = useState<"unico" | "recorrente">("recorrente");
  const [mesFim, setMesFim] = useState("");

  const fonteSelecionada = fontesAtivas.find((f) => f.id === fonteId);
  const fonteEhNotaFiscal = fonteSelecionada?.tipo === "nota_fiscal";

  function limparCampos() {
    setNome("");
    setValorParcela(null);
    setQuantidadeParcelas(12);
    setDividaId("");
    setFonteId("");
    setValor(null);
    setMesFim("");
  }

  function adicionar() {
    let candidato: AlteracaoInput;

    if (tipo === "nova_divida") {
      candidato = {
        tipo,
        mes_inicio: mesInicio,
        nome,
        valor_parcela: valorParcela ?? 0,
        quantidade_parcelas: quantidadeParcelas,
      };
    } else if (tipo === "quitacao_divida") {
      candidato = { tipo, mes_inicio: mesInicio, divida_id: dividaId };
    } else if (tipo === "informar_renda") {
      candidato = { tipo, mes_inicio: mesInicio, fonte_id: fonteId, valor: valor ?? 0 };
    } else {
      candidato = {
        tipo,
        mes_inicio: mesInicio,
        nome,
        tipo_transacao: tipoTransacao,
        valor: valor ?? 0,
        recorrencia,
        mes_fim: recorrencia === "recorrente" && mesFim ? mesFim : null,
      };
    }

    const parsed = AlteracaoInputSchema.safeParse(candidato);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }

    onAdicionar(parsed.data);
    limparCampos();
  }

  return (
    <div className="space-y-4 rounded-[10px] border border-border bg-card-bg p-4">
      <div className="space-y-2">
        <Label htmlFor="alt_tipo">Tipo de alteração</Label>
        <Select
          id="alt_tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as Tipo)}
        >
          {Object.entries(TIPO_LABEL).map(([valorOpcao, label]) => (
            <option key={valorOpcao} value={valorOpcao}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      {tipo === "nova_divida" && (
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-2">
            <Label htmlFor="alt_nome_divida">Nome</Label>
            <Input
              id="alt_nome_divida"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Financiamento reforma"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_valor_parcela">Valor da parcela</Label>
            <CurrencyInput
              id="alt_valor_parcela"
              value={valorParcela}
              onChange={setValorParcela}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_quantidade_parcelas">Quantidade de parcelas</Label>
            <Input
              id="alt_quantidade_parcelas"
              type="number"
              min={1}
              value={quantidadeParcelas}
              onChange={(e) => setQuantidadeParcelas(Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_mes_inicio_divida">Mês de início</Label>
            <Input
              id="alt_mes_inicio_divida"
              type="month"
              value={mesInicio}
              onChange={(e) => setMesInicio(e.target.value)}
            />
          </div>
        </div>
      )}

      {tipo === "quitacao_divida" && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="alt_divida_id">Dívida</Label>
            <Select
              id="alt_divida_id"
              value={dividaId}
              onChange={(e) => setDividaId(e.target.value)}
            >
              <option value="">Selecione</option>
              {dividasAtivas.map((divida) => (
                <option key={divida.id} value={divida.id}>
                  {divida.nome}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_mes_inicio_quitacao">A partir de</Label>
            <Input
              id="alt_mes_inicio_quitacao"
              type="month"
              value={mesInicio}
              onChange={(e) => setMesInicio(e.target.value)}
            />
          </div>
        </div>
      )}

      {tipo === "informar_renda" && (
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-2">
            <Label htmlFor="alt_fonte_id">Fonte de renda</Label>
            <Select
              id="alt_fonte_id"
              value={fonteId}
              onChange={(e) => setFonteId(e.target.value)}
            >
              <option value="">Selecione</option>
              {fontesAtivas.map((fonte) => (
                <option key={fonte.id} value={fonte.id}>
                  {fonte.nome}
                </option>
              ))}
            </Select>
            <p className="text-xs text-ink-muted-text">
              Útil quando a fonte é de valor variável e ainda não tem nenhuma transação
              confirmada — o cenário (e a linha &quot;real&quot; dos gráficos) passam a
              considerar o valor informado aqui em vez de R$ 0.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_valor_renda">
              {fonteEhNotaFiscal ? "Valor bruto" : "Valor líquido"}
            </Label>
            <CurrencyInput id="alt_valor_renda" value={valor} onChange={setValor} />
            {fonteEhNotaFiscal && (
              <p className="text-xs text-ink-muted-text">
                O líquido é calculado com a configuração tributária vigente, igual a
                uma fonte de renda real.
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_mes_inicio_renda">A partir de</Label>
            <Input
              id="alt_mes_inicio_renda"
              type="month"
              value={mesInicio}
              onChange={(e) => setMesInicio(e.target.value)}
            />
          </div>
        </div>
      )}

      {tipo === "item_generico" && (
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-2">
            <Label htmlFor="alt_nome_item">Nome</Label>
            <Input
              id="alt_nome_item"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Freela extra"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_tipo_transacao">Receita ou despesa</Label>
            <Select
              id="alt_tipo_transacao"
              value={tipoTransacao}
              onChange={(e) => setTipoTransacao(e.target.value as "receita" | "despesa")}
            >
              <option value="despesa">Despesa</option>
              <option value="receita">Receita</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_valor_item">Valor (líquido)</Label>
            <CurrencyInput id="alt_valor_item" value={valor} onChange={setValor} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_recorrencia">Recorrência</Label>
            <Select
              id="alt_recorrencia"
              value={recorrencia}
              onChange={(e) => setRecorrencia(e.target.value as "unico" | "recorrente")}
            >
              <option value="recorrente">Recorrente</option>
              <option value="unico">Pontual (um mês só)</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="alt_mes_inicio_item">Mês de início</Label>
            <Input
              id="alt_mes_inicio_item"
              type="month"
              value={mesInicio}
              onChange={(e) => setMesInicio(e.target.value)}
            />
          </div>
          {recorrencia === "recorrente" && (
            <div className="space-y-2">
              <Label htmlFor="alt_mes_fim_item">Mês de término (opcional)</Label>
              <Input
                id="alt_mes_fim_item"
                type="month"
                value={mesFim}
                onChange={(e) => setMesFim(e.target.value)}
              />
            </div>
          )}
        </div>
      )}

      <Button type="button" variant="outline" onClick={adicionar}>
        Adicionar alteração
      </Button>
    </div>
  );
}
