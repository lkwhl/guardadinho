import { buscarConfiguracaoReserva } from "@/lib/actions/configuracao-reserva";
import { garantirHorizonteMinimo } from "@/lib/actions/materializar-projecao";
import { calcularComprometidoLivre, calcularReservaProjetada } from "@/lib/queries/projecao";
import { mesAtualSaoPaulo } from "@/lib/utils";

// Cobre o mês atual inteiro + o mês seguinte inteiro a partir de qualquer dia
// do mês atual (spec 015) — antes era 90 dias para alimentar o fluxo de caixa
// diário, removido nesta spec.
const HORIZONTE_MINIMO_DIAS = 62;
const HORIZONTE_MESES_COMPROMETIDO = 12;

export async function GET() {
  try {
    await garantirHorizonteMinimo(HORIZONTE_MINIMO_DIAS);

    const mesInicial = mesAtualSaoPaulo();

    const [configuracao, comprometidoLivrePorMes] = await Promise.all([
      buscarConfiguracaoReserva(),
      calcularComprometidoLivre(mesInicial, HORIZONTE_MESES_COMPROMETIDO),
    ]);

    const reserva = await calcularReservaProjetada(
      comprometidoLivrePorMes,
      mesInicial,
      configuracao.meta_percentual
    );

    return Response.json({
      comprometido_livre_por_mes: comprometidoLivrePorMes,
      reserva,
    });
  } catch {
    return Response.json(
      { error: "Não foi possível carregar o fluxo de caixa. Tente novamente." },
      { status: 503 }
    );
  }
}
