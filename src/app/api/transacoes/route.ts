import { listarTransacoesPorMes } from "@/lib/queries/transacoes";
import { mesAtualSaoPaulo } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mes = searchParams.get("mes") ?? mesAtualSaoPaulo();

  if (!/^\d{4}-\d{2}$/.test(mes)) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const transacoes = await listarTransacoesPorMes(mes);
    return Response.json(transacoes);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar as transações. Tente novamente." },
      { status: 503 }
    );
  }
}
