import {
  ConfiguracaoReservaError,
  atualizarConfiguracaoReserva,
  buscarConfiguracaoReserva,
} from "@/lib/actions/configuracao-reserva";
import { ConfiguracaoReservaInputSchema } from "@/lib/schemas/configuracao-reserva.schema";

export async function GET() {
  try {
    const configuracao = await buscarConfiguracaoReserva();
    return Response.json(configuracao);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar a meta de reserva. Tente novamente." },
      { status: 503 }
    );
  }
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = ConfiguracaoReservaInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const configuracao = await atualizarConfiguracaoReserva(parsed.data);
    return Response.json(configuracao);
  } catch (error) {
    if (error instanceof ConfiguracaoReservaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
