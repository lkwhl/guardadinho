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

export interface CicloGasto {
  rotulo: "atual" | "proximo";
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
 * dias restantes (ciclo atual) ou todos os dias (próximo ciclo). O ciclo é
 * delimitado pelos dias de recebimento das fontes ativas (ADR-002) — é um
 * orçamento planejado, não saldo bancário.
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
  const dias = Array.from(new Set(fontesAtivas.map((f) => f.dia_recebimento)));
  const meses = [...mesesAnteriores(hoje.slice(0, 7), 1), ...gerarMesesReferencia(hoje.slice(0, 7), 4)];
  const recebimentos = meses
    .flatMap((mes) => dias.map((dia) => construirDataNoMes(mes, dia)))
    .sort();

  const inicio = recebimentos.filter((d) => d <= hoje).at(-1)!;
  const fim = recebimentos.find((d) => d > hoje)!;
  const fimProximo = recebimentos.find((d) => d > fim)!;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("data, tipo, valor, valor_liquido")
    .gte("data", inicio)
    .lt("data", fimProximo);

  if (error) throw error;
  const linhas = (data ?? []) as LinhaCiclo[];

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

  return {
    hoje,
    ciclos: [ciclo("atual", inicio, fim), ciclo("proximo", fim, fimProximo)],
  };
}
