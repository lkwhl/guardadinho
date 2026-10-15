"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { ChevronDown, Pencil, Plus } from "lucide-react";

import { CategoriaFormDialog } from "@/components/categorias/categoria-form-dialog";
import { useCategorias } from "@/hooks/use-categorias";
import type { Categoria } from "@/lib/schemas/categoria.schema";
import { cn } from "@/lib/utils";

interface CategoriaSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  tipo: Categoria["tipo"];
  /** Restringe a lista a um subtipo (Casa, spec 036; Investimentos, spec 037). */
  subtipo?: Categoria["subtipo"];
  "aria-invalid"?: boolean;
}

export function CategoriaSelect({
  id,
  value,
  onChange,
  tipo,
  subtipo,
  "aria-invalid": ariaInvalid,
}: CategoriaSelectProps) {
  const { data: categorias } = useCategorias();
  const [open, setOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<Categoria | null>(null);

  const aceita = (categoria: Categoria) =>
    categoria.tipo === tipo && (!subtipo || categoria.subtipo === subtipo);
  const categoriasDoTipo = categorias?.filter(aceita) ?? [];
  const categoriaSelecionada = categoriasDoTipo.find((categoria) => categoria.id === value);
  const criandoNova = categoriaEditando === null;

  function abrirCriacao() {
    setCategoriaEditando(null);
    setFormOpen(true);
    setOpen(false);
  }

  function abrirEdicao(categoria: Categoria) {
    setCategoriaEditando(categoria);
    setFormOpen(true);
  }

  function selecionar(categoriaId: string) {
    onChange(categoriaId);
    setOpen(false);
  }

  function aoSalvarCategoria(categoriaSalva: Categoria) {
    if (criandoNova) {
      if (aceita(categoriaSalva)) onChange(categoriaSalva.id);
      return;
    }
    if (categoriaSalva.id === value && !aceita(categoriaSalva)) {
      onChange("");
    }
  }

  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            id={id}
            aria-invalid={ariaInvalid}
            className={cn(
              "flex h-11 w-full items-center justify-between rounded-[10px] border border-input bg-bg px-3.5 py-2 text-sm text-ink",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              "aria-invalid:border-destructive aria-invalid:ring-destructive"
            )}
          >
            <span className={cn("truncate", !categoriaSelecionada && "text-ink-muted")}>
              {categoriaSelecionada?.nome ?? "Selecione"}
            </span>
            <ChevronDown className="size-4 shrink-0 text-ink-muted" />
          </button>
        </Popover.Trigger>

        {/*
          Sem Popover.Portal: o formulário aberto pelo componente é um
          <dialog> nativo (showModal), que torna inerte tudo fora de si —
          incluindo conteúdo portalizado para o body. Sem Portal, o painel
          permanece descendente do <dialog> que o envolve e continua
          interativo. O posicionamento via Popper (position: fixed) já
          escapa do overflow do formulário sem precisar de Portal.
        */}
        <Popover.Content
          align="start"
          sideOffset={4}
          className="z-50 max-h-64 w-[var(--radix-popper-anchor-width)] overflow-y-auto rounded-[10px] border border-border bg-card-bg p-1 shadow-md"
        >
          <button
            type="button"
            onClick={abrirCriacao}
            className="flex w-full items-center gap-2 rounded-[6px] px-2 py-2 text-left text-sm font-medium text-ink hover:bg-muted"
          >
            <Plus className="size-4" />
            Nova categoria
          </button>

          <div className="my-1 h-px bg-border" />

          {categoriasDoTipo.length === 0 && (
            <p className="px-2 py-2 text-sm text-ink-muted-text">
              Nenhuma categoria cadastrada
            </p>
          )}

          {categoriasDoTipo.map((categoria) => (
            <div key={categoria.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => selecionar(categoria.id)}
                className="flex-1 truncate rounded-[6px] px-2 py-2 text-left text-sm text-ink hover:bg-muted"
              >
                {categoria.nome}
              </button>
              <button
                type="button"
                aria-label={`Editar ${categoria.nome}`}
                onClick={() => abrirEdicao(categoria)}
                className="alvo-toque rounded-[6px] p-2 text-ink-muted hover:bg-muted hover:text-ink"
              >
                <Pencil className="size-3.5" />
              </button>
            </div>
          ))}
        </Popover.Content>
      </Popover.Root>

      <CategoriaFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        categoria={categoriaEditando}
        tipoInicial={tipo}
        subtipoInicial={subtipo}
        onSaved={aoSalvarCategoria}
      />
    </>
  );
}
