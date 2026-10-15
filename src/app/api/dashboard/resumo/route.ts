import { buscarResumoDashboard } from "@/lib/queries/dashboard";

/** Dados consolidados do dashboard essencial (spec 033, ADR-001). */
export async function GET() {
  try {
    const resumo = await buscarResumoDashboard();
    return Response.json(resumo);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar o dashboard. Tente novamente." },
      { status: 503 }
    );
  }
}
