import { ProjecaoError, materializarProjecao } from "@/lib/actions/materializar-projecao";
import { buscarResumoMensal } from "@/lib/queries/projecao";
import { MaterializarProjecaoInputSchema } from "@/lib/schemas/projecao.schema";
import { mesAtualSaoPaulo } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mesInicial = searchParams.get("mes_inicial") ?? mesAtualSaoPaulo();
  const meses = Number(searchParams.get("meses") ?? "1");

  if (!Number.isInteger(meses) || meses < 1 || meses > 12) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resumo = await buscarResumoMensal(mesInicial, meses);
    return Response.json(resumo);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar o resumo da projeção. Tente novamente." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = MaterializarProjecaoInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resultado = await materializarProjecao(parsed.data);
    return Response.json(resultado, { status: 201 });
  } catch (error) {
    if (error instanceof ProjecaoError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
