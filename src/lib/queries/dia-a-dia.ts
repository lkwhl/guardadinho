import { differenceInCalendarDays } from "date-fns";

import { listarFontesRenda } from "@/lib/queries/fontes-renda";
import { createClient } from "@/lib/supabase/server";
import {
  construirDataNoMes,
  gerarMesesReferencia,
  hojeSaoPaulo,
  mesesAnteriores,
} from "@/lib/utils";

export class DiaADiaError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DiaADiaError";
    this.status = status;
  }
}

const TAMANHO_PAGINA = 1000;

export interface CicloGasto {
  rotulo: "atual" | "proximo" | "futuro";
  /** "YYYY-MM-DD", inclusivo. */
  inicio: string;
  /** "YYYY-MM-DD", exclusivo — o próximo dia de recebimento. */
  fim: string;
  dias: number;
  dias_restantes: number;
  receita: number;
  contas: number;
  disponivel: number;
  por_dia: number;
}

export interface GastoDiarioResultado {
  hoje: string;
  ciclos: CicloGasto[];
}

interface LinhaCiclo {
  data: string;
  tipo: "receita" | "despesa";
  valor: number;
  valor_liquido: number | null;
}

function paraDate(dataIso: string): Date {
  const [ano, mes, dia] = dataIso.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

function diasEntre(inicio: string, fim: string): number {
  return differenceInCalendarDays(paraDate(fim), paraDate(inicio));
}

/**
 * Quanto sobra para o dia a dia por ciclo de salário (spec 031): receita
 * líquida do ciclo − contas do ciclo (pagas ou projetadas, ADR-001), sobre os
 * dias restantes (ciclo atual) ou todos os dias (demais ciclos). O ciclo é
 * delimitado pelos dias de recebimento das fontes ativas (ADR-002) — é um
 * orçamento planejado, não saldo bancário. Retorna os ciclos que começam nos
 * 12 meses a partir do início do ciclo atual.
 */
export async function calcularGastoDiario(): Promise<GastoDiarioResultado> {
  const fontesAtivas = (await listarFontesRenda()).filter((f) => f.ativo);
  if (fontesAtivas.length === 0) {
    throw new DiaADiaError(
      "Cadastre uma fonte de renda ativa com dia de recebimento para calcular o gasto diário.",
      409
    );
  }

  const hoje = hojeSaoPaulo();
  const mesAtual = hoje.slice(0, 7);
  const dias = Array.from(new Set(fontesAtivas.map((f) => f.dia_recebimento)));
  // O mês de hoje + 12 sempre contém o fim do último ciclo da janela.
  const meses = [
    ...mesesAnteriores(mesAtual, 1),
    ...gerarMesesReferencia(mesAtual, 13),
  ];
  // Set: dias 30 e 31 clampam para a mesma data em meses curtos.
  const recebimentos = Array.from(
    new Set(meses.flatMap((mes) => dias.map((dia) => construirDataNoMes(mes, dia))))
  ).sort();

  const indiceAtual = recebimentos.indexOf(recebimentos.filter((d) => d <= hoje).at(-1)!);
  const inicioAtual = recebimentos[indiceAtual];
  // Mesma data do início do ciclo atual, 12 meses depois — clampada, porque
  // 29/02 não existe no ano seguinte.
  const limite = construirDataNoMes(
    `${Number(inicioAtual.slice(0, 4)) + 1}${inicioAtual.slice(4, 7)}`,
    Number(inicioAtual.slice(8))
  );
  const inicios = recebimentos.filter((d, i) => i >= indiceAtual && d < limite);
  const fimUltimo = recebimentos[indiceAtual + inicios.length];

  const supabase = await createClient();
  const linhas: LinhaCiclo[] = [];
  // O PostgREST devolve no máximo 1000 linhas por requisição — 12 meses podem passar disso.
  for (let de = 0; ; de += TAMANHO_PAGINA) {
    const { data, error } = await supabase
      .from("transactions")
      .select("data, tipo, valor, valor_liquido")
      .gte("data", inicioAtual)
      .lt("data", fimUltimo)
      .order("data", { ascending: true })
      .order("id", { ascending: true })
      .range(de, de + TAMANHO_PAGINA - 1);

    if (error) throw error;
    linhas.push(...((data ?? []) as LinhaCiclo[]));
    if ((data ?? []).length < TAMANHO_PAGINA) break;
  }

  function ciclo(rotulo: CicloGasto["rotulo"], a: string, b: string): CicloGasto {
    const doCiclo = linhas.filter((l) => l.data >= a && l.data < b);
    const receita = doCiclo
      .filter((l) => l.tipo === "receita")
      .reduce((s, l) => s + (l.valor_liquido ?? l.valor), 0);
    const contas = doCiclo.filter((l) => l.tipo === "despesa").reduce((s, l) => s + l.valor, 0);
    const disponivel = receita - contas;
    const totalDias = diasEntre(a, b);
    const diasRestantes = rotulo === "atual" ? Math.max(1, diasEntre(hoje, b)) : totalDias;
    return {
      rotulo,
      inicio: a,
      fim: b,
      dias: totalDias,
      dias_restantes: diasRestantes,
      receita,
      contas,
      disponivel,
      por_dia: disponivel / diasRestantes,
    };
  }

  const rotulos = ["atual", "proximo"] as const;
  return {
    hoje,
    ciclos: inicios.map((a, i) =>
      ciclo(rotulos[i] ?? "futuro", a, recebimentos[indiceAtual + i + 1])
    ),
  };
}
