import { contarReceitasElegiveisEmMassa } from "@/lib/queries/transacoes";

const MES_REGEX = /^\d{4}-\d{2}$/;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const incomeSourceIdParam = searchParams.get("income_source_id");
  const mesInicio = searchParams.get("mes_inicio");
  const mesFim = searchParams.get("mes_fim");

  if (
    !incomeSourceIdParam ||
    !mesInicio ||
    !mesFim ||
    !MES_REGEX.test(mesInicio) ||
    !MES_REGEX.test(mesFim)
  ) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const incomeSourceId = incomeSourceIdParam === "cenario" ? null : incomeSourceIdParam;

  try {
    const quantidade = await contarReceitasElegiveisEmMassa(incomeSourceId, mesInicio, mesFim);
    return Response.json({ quantidade });
  } catch {
    return Response.json(
      { error: "Não foi possível calcular a prévia. Tente novamente." },
      { status: 503 }
    );
  }
}
