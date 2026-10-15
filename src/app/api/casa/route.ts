import { buscarResumoCasa } from "@/lib/queries/casa";
import { mesAtualSaoPaulo } from "@/lib/utils";

/** Dados consolidados da Casa para um mês (spec 036, RNF02). */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mes = searchParams.get("mes") ?? mesAtualSaoPaulo();

  if (!/^\d{4}-\d{2}$/.test(mes)) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const resumo = await buscarResumoCasa(mes);
    return Response.json(resumo);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar a Casa. Tente novamente." },
      { status: 503 }
    );
  }
}
