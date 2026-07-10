import { buscarConfiguracaoReserva } from "@/lib/actions/configuracao-reserva";
import { garantirHorizonteMinimo } from "@/lib/actions/materializar-projecao";
import {
  calcularComprometidoLivre,
  calcularFluxoCaixaDiario,
  calcularReservaProjetada,
} from "@/lib/queries/projecao";
import { mesAtualSaoPaulo } from "@/lib/utils";

const HORIZONTE_MINIMO_DIAS = 90;
const HORIZONTE_MESES_COMPROMETIDO = 12;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dias = Number(searchParams.get("dias") ?? "90");

  if (!Number.isInteger(dias) || dias < 1 || dias > 90) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    await garantirHorizonteMinimo(HORIZONTE_MINIMO_DIAS);

    const mesInicial = mesAtualSaoPaulo();

    const [configuracao, comprometidoLivrePorMes, fluxoDiario] = await Promise.all([
      buscarConfiguracaoReserva(),
      calcularComprometidoLivre(mesInicial, HORIZONTE_MESES_COMPROMETIDO),
      calcularFluxoCaixaDiario(dias),
    ]);

    const reserva = await calcularReservaProjetada(
      comprometidoLivrePorMes,
      mesInicial,
      configuracao.meta_percentual
    );

    return Response.json({
      comprometido_livre_por_mes: comprometidoLivrePorMes,
      reserva,
      fluxo_diario: fluxoDiario,
    });
  } catch {
    return Response.json(
      { error: "Não foi possível carregar o fluxo de caixa. Tente novamente." },
      { status: 503 }
    );
  }
}
