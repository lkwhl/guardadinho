import { SimuladorError, atualizarCenario, excluirCenario } from "@/lib/actions/simulador";
import { calcularProjecaoCenario } from "@/lib/queries/simulador-projecao";
import { buscarCenarioComAlteracoes } from "@/lib/queries/simulador";
import {
  CenarioAtualizarInputSchema,
  HorizonteMesesQuerySchema,
} from "@/lib/schemas/simulador.schema";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { searchParams } = new URL(request.url);
  const parsedMeses = HorizonteMesesQuerySchema.safeParse(
    searchParams.get("meses") ?? undefined
  );
  if (!parsedMeses.success) {
    return Response.json({ error: "Horizonte inválido" }, { status: 400 });
  }

  try {
    const cenario = await buscarCenarioComAlteracoes(id);
    if (!cenario) {
      return Response.json({ error: "Cenário não encontrado" }, { status: 404 });
    }

    const resultado = await calcularProjecaoCenario(cenario.alteracoes, parsedMeses.data);
    return Response.json({
      cenario: cenario.cenario,
      alteracoes: cenario.alteracoes,
      projecao: resultado.projecao,
      avisos: resultado.avisos,
    });
  } catch {
    return Response.json(
      { error: "Não foi possível calcular a projeção do cenário. Tente novamente." },
      { status: 503 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = CenarioAtualizarInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resultado = await atualizarCenario(id, parsed.data);
    return Response.json(resultado);
  } catch (error) {
    if (error instanceof SimuladorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    await excluirCenario(id);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof SimuladorError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
