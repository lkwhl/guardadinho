import { calcularComprometidoLivre } from "@/lib/queries/projecao";
import type {
  PlanoCompra,
  SimularCompraInput,
  SimularCompraResultado,
} from "@/lib/schemas/compra.schema";
import { gerarMesesReferencia, mesAtualSaoPaulo } from "@/lib/utils";

const HORIZONTE_MESES = 12;
const NUM_PARCELAS_PADRAO = [2, 3, 4, 5, 6];

/**
 * Plano à vista: acumula o "livre" mês a mês (sem gastar nada) até juntar o
 * valor total — viável se essa soma alcançar o valor dentro do horizonte.
 */
function avaliarAVista(
  livrePorMes: number[],
  valorTotal: number
): { viavel: boolean; mesConclusaoIndex: number } {
  let acumulado = 0;
  for (let i = 0; i < livrePorMes.length; i++) {
    acumulado += livrePorMes[i];
    if (acumulado < 0) {
      return { viavel: false, mesConclusaoIndex: -1 };
    }
    if (acumulado >= valorTotal) {
      return { viavel: true, mesConclusaoIndex: i };
    }
  }
  return { viavel: false, mesConclusaoIndex: -1 };
}

/**
 * Plano fracionado: compra um item por mês, pago à vista a cada mês
 * (ADR-007, spec 009 — sem cartão de crédito, sem juros). Inviável (RF11)
 * se o saldo livre acumulado ficar negativo em algum mês do plano.
 */
function avaliarFracionado(
  livrePorMes: number[],
  valorPorParcela: number,
  numParcelas: number
): { viavel: boolean; mesConclusaoIndex: number } {
  if (numParcelas > livrePorMes.length) {
    return { viavel: false, mesConclusaoIndex: -1 };
  }

  let acumulado = 0;
  for (let i = 0; i < numParcelas; i++) {
    acumulado += livrePorMes[i] - valorPorParcela;
    if (acumulado < 0) {
      return { viavel: false, mesConclusaoIndex: -1 };
    }
  }
  return { viavel: true, mesConclusaoIndex: numParcelas - 1 };
}

/**
 * Simula planos de compra à vista vs. fracionada (RF10-RF14, spec 009) —
 * efêmero, nada é persistido (RF14, ADR-005).
 */
export async function simularCompra(
  input: SimularCompraInput
): Promise<SimularCompraResultado> {
  const mesInicial = mesAtualSaoPaulo();
  const mesesHorizonte = gerarMesesReferencia(mesInicial, HORIZONTE_MESES);
  const comprometidoLivre = await calcularComprometidoLivre(mesInicial, HORIZONTE_MESES);
  const livrePorMesMap = new Map(comprometidoLivre.map((m) => [m.mes_referencia, m.livre]));
  const livrePorMes = mesesHorizonte.map((mes) => livrePorMesMap.get(mes) ?? 0);

  const numsParcelasFracionado = input.num_itens ? [input.num_itens] : NUM_PARCELAS_PADRAO;

  const candidatos: { plano: PlanoCompra; mesConclusaoIndex: number }[] = [];

  const aVista = avaliarAVista(livrePorMes, input.valor_total);
  candidatos.push({
    plano: {
      tipo: "a_vista",
      num_parcelas: 1,
      valor_por_parcela: input.valor_total,
      mes_conclusao: mesesHorizonte[Math.max(0, aVista.mesConclusaoIndex)],
      viavel: aVista.viavel,
      recomendado: false,
    },
    mesConclusaoIndex: aVista.mesConclusaoIndex,
  });

  for (const numParcelas of numsParcelasFracionado) {
    const valorPorParcela = input.valor_total / numParcelas;
    const resultado = avaliarFracionado(livrePorMes, valorPorParcela, numParcelas);
    candidatos.push({
      plano: {
        tipo: "fracionado",
        num_parcelas: numParcelas,
        valor_por_parcela: valorPorParcela,
        mes_conclusao: mesesHorizonte[Math.max(0, resultado.mesConclusaoIndex)],
        viavel: resultado.viavel,
        recomendado: false,
      },
      mesConclusaoIndex: resultado.mesConclusaoIndex,
    });
  }

  const viaveis = candidatos.filter((c) => c.plano.viavel);

  if (viaveis.length === 0) {
    return {
      planos: [],
      aviso: `Nenhum plano viável no horizonte de ${HORIZONTE_MESES} meses.`,
    };
  }

  const melhor = viaveis.reduce((menor, atual) =>
    atual.mesConclusaoIndex < menor.mesConclusaoIndex ? atual : menor
  );
  melhor.plano.recomendado = true;

  return { planos: candidatos.map((c) => c.plano), aviso: null };
}
