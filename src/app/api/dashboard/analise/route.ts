import { AnaliseIAError, gerarAnaliseIA } from "@/lib/actions/gerar-analise-ia";
import { buscarResumoMensal } from "@/lib/queries/projecao";
import { AnaliseIAInputSchema } from "@/lib/schemas/projecao.schema";
import { mesAtualSaoPaulo } from "@/lib/utils";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = AnaliseIAInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const mesInicial = parsed.data.mes_inicial ?? mesAtualSaoPaulo();
  const meses = parsed.data.meses ?? 6;

  try {
    const resumo = await buscarResumoMensal(mesInicial, meses);

    const temDado = resumo.saldo_por_mes.some(
      (s) => s.receita > 0 || s.despesa > 0
    );
    if (!temDado) {
      return Response.json(
        { error: "Nenhuma transação materializada neste horizonte ainda." },
        { status: 422 }
      );
    }

    const texto = await gerarAnaliseIA(resumo);
    return Response.json({ texto });
  } catch (error) {
    if (error instanceof AnaliseIAError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json(
      { error: "Não foi possível gerar a análise agora. Tente novamente." },
      { status: 503 }
    );
  }
}
