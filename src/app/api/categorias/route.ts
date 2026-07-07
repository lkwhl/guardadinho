import { CategoriaError, criarCategoria } from "@/lib/actions/categorias";
import { listarCategorias } from "@/lib/queries/categorias";
import { CategoriaInputSchema } from "@/lib/schemas/categoria.schema";

export async function GET() {
  try {
    const categorias = await listarCategorias();
    return Response.json(categorias);
  } catch {
    return Response.json(
      { error: "Não foi possível carregar as categorias. Tente novamente." },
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

  const parsed = CategoriaInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const categoria = await criarCategoria(parsed.data);
    return Response.json(categoria, { status: 201 });
  } catch (error) {
    if (error instanceof CategoriaError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
