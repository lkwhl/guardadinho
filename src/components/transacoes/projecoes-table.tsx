"use client";

import { useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";

import { CardLista, ListaCards } from "@/components/ui/lista-cards";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Transacao } from "@/lib/schemas/transacao.schema";
import { formatarDataIso } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const TIPO_LABEL: Record<Transacao["tipo"], string> = {
  receita: "Receita",
  despesa: "Despesa",
};

interface ProjecoesTableProps {
  projecoes: Transacao[];
  selecionadas: Set<string>;
  todasSelecionadas: boolean;
  onAlternarSelecao: (id: string) => void;
  onAlternarSelecionarTodas: () => void;
  nomeCategoria: (categoriaId: string) => string;
  nomeOrigem: (transacao: Transacao) => string;
}

const columnHelper = createColumnHelper<Transacao>();

/** Tabela pura de projeções (RF02, spec 016), com ordenação por coluna (RF05,
 * spec 017) — mesmo padrão de `SortingState` já usado em `TransacoesTable`. */
export function ProjecoesTable({
  projecoes,
  selecionadas,
  todasSelecionadas,
  onAlternarSelecao,
  onAlternarSelecionarTodas,
  nomeCategoria,
  nomeOrigem,
}: ProjecoesTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "data", desc: false }]);

  const columns = [
    columnHelper.display({
      id: "selecao",
      header: () => (
        <input
          type="checkbox"
          aria-label="Selecionar todas"
          checked={todasSelecionadas}
          onChange={onAlternarSelecionarTodas}
          className="size-4"
        />
      ),
      cell: (info) => (
        <input
          type="checkbox"
          aria-label="Selecionar transação"
          checked={selecionadas.has(info.row.original.id)}
          onChange={() => onAlternarSelecao(info.row.original.id)}
          className="size-4"
        />
      ),
    }),
    columnHelper.accessor("data", {
      header: "Data",
      cell: (info) => formatarDataIso(info.getValue()),
    }),
    columnHelper.accessor((t) => nomeCategoria(t.categoria_id), {
      id: "categoria",
      header: "Categoria",
    }),
    columnHelper.accessor("tipo", {
      header: "Tipo",
      cell: (info) => TIPO_LABEL[info.getValue()],
    }),
    columnHelper.accessor((t) => nomeOrigem(t), {
      id: "origem",
      header: "Origem",
    }),
    columnHelper.accessor("valor", {
      header: "Valor",
      cell: (info) => formatterMoeda.format(info.getValue()),
    }),
  ];

  const table = useReactTable({
    data: projecoes,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <>
      <div className="hidden min-[980px]:block">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        type="button"
                        className="flex items-center gap-1"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="size-3" />
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <label className="flex min-h-11 items-center gap-3 px-1 text-sm text-ink min-[980px]:hidden">
        <input
          type="checkbox"
          checked={todasSelecionadas}
          onChange={onAlternarSelecionarTodas}
          className="alvo-toque size-5"
        />
        Selecionar todas
      </label>

      <ListaCards>
        {table.getRowModel().rows.map(({ original: transacao }) => (
          <CardLista
            key={transacao.id}
            inicio={
              <input
                type="checkbox"
                aria-label="Selecionar transação"
                checked={selecionadas.has(transacao.id)}
                onChange={() => onAlternarSelecao(transacao.id)}
                className="alvo-toque mt-0.5 size-5 shrink-0"
              />
            }
            titulo={nomeOrigem(transacao)}
            subtitulo={`${formatarDataIso(transacao.data)} · ${TIPO_LABEL[transacao.tipo]} · ${nomeCategoria(transacao.categoria_id)}`}
            destaque={formatterMoeda.format(transacao.valor)}
          />
        ))}
      </ListaCards>
    </>
  );
}
