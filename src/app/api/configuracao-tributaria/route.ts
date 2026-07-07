import {
  PjTaxConfigError,
  atualizarVigenciaAtual,
  criarNovaVigenciaTributaria,
  excluirVigenciaAtual,
} from "@/lib/actions/pj-tax-config";
import { buscarVigenciasTributarias } from "@/lib/queries/pj-tax-config";
import { PjTaxConfigInputSchema } from "@/lib/schemas/pj-tax-config.schema";

export async function GET() {
  try {
    const vigencias = await buscarVigenciasTributarias();
    return Response.json(vigencias);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar a configuração tributária. Tente novamente." },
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

  const parsed = PjTaxConfigInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const vigencia = await criarNovaVigenciaTributaria(parsed.data);
    return Response.json(vigencia, { status: 201 });
  } catch (error) {
    if (error instanceof PjTaxConfigError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = PjTaxConfigInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const vigencia = await atualizarVigenciaAtual(parsed.data);
    return Response.json(vigencia);
  } catch (error) {
    if (error instanceof PjTaxConfigError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const vigenciaReaberta = await excluirVigenciaAtual();
    return Response.json({ atual: vigenciaReaberta });
  } catch (error) {
    if (error instanceof PjTaxConfigError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
