import {
  atualizarCategoria,
  CategoriaError,
  excluirCategoria,
} from "@/lib/actions/categorias";
import { CategoriaInputSchema } from "@/lib/schemas/categoria.schema";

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

  const parsed = CategoriaInputSchema.safeParse(body);
  if (!parsed.success) {
    // 422 com a mensagem do zod (RF08, spec 032) — ex.: subtipo fora do tipo.
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos" },
      { status: 422 }
    );
  }

  try {
    const categoria = await atualizarCategoria(id, parsed.data);
    return Response.json(categoria);
  } catch (error) {
    if (error instanceof CategoriaError) {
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
    await excluirCategoria(id);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof CategoriaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
