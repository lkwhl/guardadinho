/**
 * Simulação de estratégias de pagamento de dívidas com aporte extra mensal
 * (spec 030). Cálculo puro, no client, sobre o payload de `GET /api/dividas`
 * (ADR-001 da spec) — sem juros (ADR-035 do PRD), então o total pago é o mesmo
 * em qualquer ordem; o que muda é quando cada dívida acaba e quanto caixa
 * mensal fica livre no caminho.
 */

export type EstrategiaChave = "menor_saldo" | "maior_parcela" | "menos_parcelas";

export interface DividaSimulavel {
  id: string;
  nome: string;
  valor_parcela: number;
  parcelas_restantes: number;
}

export interface QuitacaoSimulada {
  divida_id: string;
  nome: string;
  /** Mês (1 = mês atual) em que a dívida é quitada com o aporte. */
  mes_com_aporte: number;
  /** Mês em que seria quitada só com as parcelas mínimas. */
  mes_sem_aporte: number;
}

export interface ResultadoEstrategia {
  chave: EstrategiaChave;
  nome: string;
  descricao: string;
  quitacoes: QuitacaoSimulada[];
  mes_final: number;
  /** Σ, mês a mês, das parcelas já liberadas por dívidas quitadas antes daquele mês. */
  caixa_liberado_acumulado: number;
  recomendada: boolean;
}

const ESTRATEGIAS: {
  chave: EstrategiaChave;
  nome: string;
  descricao: string;
  ordenar: (a: DividaSimulavel, b: DividaSimulavel) => number;
}[] = [
  {
    chave: "menor_saldo",
    nome: "Menor saldo primeiro",
    descricao: "Bola de neve: quita a menor dívida primeiro, para ter a primeira vitória rápido.",
    ordenar: (a, b) =>
      a.valor_parcela * a.parcelas_restantes - b.valor_parcela * b.parcelas_restantes,
  },
  {
    chave: "maior_parcela",
    nome: "Maior parcela primeiro",
    descricao: "Ataca a parcela mais pesada, para liberar mais caixa mensal o quanto antes.",
    ordenar: (a, b) => b.valor_parcela - a.valor_parcela,
  },
  {
    chave: "menos_parcelas",
    nome: "Menos parcelas restantes primeiro",
    descricao: "Termina o que já está perto do fim, reduzindo o número de dívidas abertas.",
    ordenar: (a, b) => a.parcelas_restantes - b.parcelas_restantes,
  },
];

// ponytail: guarda contra loop infinito por dado inconsistente (parcela 0); 600 meses = 50 anos.
const MAX_MESES = 600;

function simular(
  dividas: DividaSimulavel[],
  aporte: number,
  ordenar: (a: DividaSimulavel, b: DividaSimulavel) => number
): Omit<ResultadoEstrategia, "chave" | "nome" | "descricao" | "recomendada"> {
  const ordem = [...dividas].sort(ordenar);
  const saldo = new Map(dividas.map((d) => [d.id, d.valor_parcela * d.parcelas_restantes]));
  const mesQuitacao = new Map<string, number>();
  // Sem aporte, a parcela liberada não rola — mantém os meses da projeção
  // simples (RF06); com aporte, rola sempre (ADR-003).
  const rolar = aporte > 0;
  let parcelasLiberadas = 0;
  let caixaAcumulado = 0;
  let mes = 0;

  while (mes < MAX_MESES && Array.from(saldo.values()).some((s) => s > 0)) {
    mes++;
    caixaAcumulado += parcelasLiberadas;
    let extra = aporte + (rolar ? parcelasLiberadas : 0);

    for (const d of dividas) {
      const s = saldo.get(d.id)!;
      if (s > 0) saldo.set(d.id, s - Math.min(d.valor_parcela, s));
    }
    for (const d of ordem) {
      const s = saldo.get(d.id)!;
      if (s <= 0 || extra <= 0) continue;
      const pago = Math.min(extra, s);
      saldo.set(d.id, s - pago);
      extra -= pago;
    }
    for (const d of dividas) {
      if (saldo.get(d.id)! <= 0 && !mesQuitacao.has(d.id)) {
        mesQuitacao.set(d.id, mes);
        parcelasLiberadas += d.valor_parcela;
      }
    }
  }

  return {
    quitacoes: ordem.map((d) => ({
      divida_id: d.id,
      nome: d.nome,
      mes_com_aporte: mesQuitacao.get(d.id) ?? MAX_MESES,
      mes_sem_aporte: d.parcelas_restantes,
    })),
    mes_final: mes,
    caixa_liberado_acumulado: caixaAcumulado,
  };
}

/** Compara as três estratégias e marca a recomendada (RF04: maior caixa liberado; empate → bola de neve). */
export function compararEstrategias(
  dividas: DividaSimulavel[],
  aporte: number
): ResultadoEstrategia[] {
  const resultados = ESTRATEGIAS.map((e) => ({
    chave: e.chave,
    nome: e.nome,
    descricao: e.descricao,
    recomendada: false,
    ...simular(dividas, Math.max(0, aporte), e.ordenar),
  }));

  if (dividas.length > 0) {
    const melhor = resultados.reduce((a, b) =>
      b.caixa_liberado_acumulado > a.caixa_liberado_acumulado ? b : a
    );
    melhor.recomendada = true;
  }

  return resultados;
}
