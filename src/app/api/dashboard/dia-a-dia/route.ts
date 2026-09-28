import { DiaADiaError, calcularGastoDiario } from "@/lib/queries/dia-a-dia";

export async function GET() {
  try {
    return Response.json(await calcularGastoDiario());
  } catch (error) {
    if (error instanceof DiaADiaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json(
      { error: "Não foi possível calcular o gasto diário. Tente novamente." },
      { status: 503 }
    );
  }
}
