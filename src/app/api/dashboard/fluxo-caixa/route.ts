import { buscarConfiguracaoReserva } from "@/lib/actions/configuracao-reserva";
import { calcularComprometidoLivre, calcularReservaProjetada } from "@/lib/queries/projecao";
import { mesAtualSaoPaulo } from "@/lib/utils";

const HORIZONTE_MESES_COMPROMETIDO = 12;

export async function GET() {
  try {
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
