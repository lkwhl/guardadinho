"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { CategoriaFormDialog } from "@/components/categorias/categoria-form-dialog";
import { Button } from "@/components/ui/button";
import { useCategorias, useExcluirCategoria } from "@/hooks/use-categorias";
import { SUBTIPO_LABEL, type Categoria } from "@/lib/schemas/categoria.schema";

const TIPO_LABEL: Record<Categoria["tipo"], string> = {
  receita: "Receita",
  despesa: "Despesa",
};

export default function CategoriasPage() {
  const { data: categorias, isLoading, isError } = useCategorias();
  const excluir = useExcluirCategoria();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState<Categoria | null>(
    null
  );

  function abrirNova() {
    setCategoriaEmEdicao(null);
    setDialogOpen(true);
  }

  function abrirEdicao(categoria: Categoria) {
    setCategoriaEmEdicao(categoria);
    setDialogOpen(true);
  }

  function handleExcluir(categoria: Categoria) {
    if (!window.confirm(`Excluir a categoria "${categoria.nome}"?`)) return;

    excluir.mutate(categoria.id, {
      onError: (error) => toast.error(error.message),
    });
  }

  const grupos =
    categorias?.reduce<Record<Categoria["tipo"], Categoria[]>>(
      (acc, categoria) => {
        acc[categoria.tipo].push(categoria);
        return acc;
      },
      { receita: [], despesa: [] }
    ) ?? null;

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[26px] font-semibold text-ink">Categorias</h1>
        <Button type="button" onClick={abrirNova}>
          <Plus className="size-4" />
          Nova categoria
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-ink-muted-text">Carregando categorias...</p>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as categorias. Tente novamente.
        </p>
      )}

      {grupos && categorias?.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhuma categoria cadastrada ainda.
        </p>
      )}

      {grupos &&
        (["receita", "despesa"] as const).map((tipo) =>
          grupos[tipo].length ? (
            <div key={tipo} className="space-y-2">
              <h2 className="text-sm font-medium text-ink-muted-text">
                {TIPO_LABEL[tipo]}
              </h2>
              <ul className="divide-y divide-divider rounded-[14px] border border-border bg-card-bg">
                {grupos[tipo].map((categoria) => (
                  <li
                    key={categoria.id}
                    className="flex items-center justify-between px-4 py-3"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-sm text-ink">
                      <span className="truncate">{categoria.nome}</span>
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-ink-muted-text">
                        {SUBTIPO_LABEL[categoria.subtipo]}
                      </span>
                    </span>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => abrirEdicao(categoria)}
                        aria-label={`Editar ${categoria.nome}`}
                        className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExcluir(categoria)}
                        aria-label={`Excluir ${categoria.nome}`}
                        className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        )}

      <CategoriaFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categoria={categoriaEmEdicao}
      />
    </div>
  );
}
