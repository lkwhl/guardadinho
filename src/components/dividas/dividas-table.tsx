"use client";

import { useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown, HandCoins, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { AcaoCard, CardLista, ListaCards } from "@/components/ui/lista-cards";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCategorias } from "@/hooks/use-categorias";
import { useAtualizarDivida } from "@/hooks/use-dividas";
import type { DividaComStatus } from "@/lib/queries/dividas";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Marca itens da reserva mínima (spec 037, RF02). */
function EssencialBadge() {
  return (
    <span className="inline-block rounded-full bg-accent-soft-bg px-2 py-0.5 text-[11px] font-semibold text-accent-soft-text">
      Essencial
    </span>
  );
}

interface DividasTableProps {
  dividas: DividaComStatus[];
  onEditar: (divida: DividaComStatus) => void;
  onQuitarAntecipadamente: (divida: DividaComStatus) => void;
}

const columnHelper = createColumnHelper<DividaComStatus>();

export function DividasTable({
  dividas,
  onEditar,
  onQuitarAntecipadamente,
}: DividasTableProps) {
  const { data: categorias } = useCategorias();
  const atualizar = useAtualizarDivida();
  const [sorting, setSorting] = useState<SortingState>([]);

  const nomeCategoriaPorId = useMemo(() => {
    return new Map(categorias?.map((categoria) => [categoria.id, categoria.nome]));
  }, [categorias]);

  function alternarAtivo(divida: DividaComStatus) {
    atualizar.mutate(
      {
        id: divida.id,
        input: {
          categoria_id: divida.categoria_id,
          nome: divida.nome,
          valor_parcela: divida.valor_parcela,
          quantidade_parcelas: divida.quantidade_parcelas,
          dia_vencimento: divida.dia_vencimento,
          data_inicio: divida.data_inicio,
          ativo: !divida.ativo,
          // Inalteradas: o toggle segue o fluxo de edição sem recálculo (spec 032).
          parcelas_pagas: divida.parcelas_pagas,
        },
      },
      { onError: (error) => toast.error(error.message) }
    );
  }

  const columns = [
    columnHelper.accessor("nome", {
      header: "Nome",
      cell: (info) => (
        <span className="flex items-center gap-2">
          {info.getValue()}
          {info.row.original.essencial && <EssencialBadge />}
        </span>
      ),
    }),
    columnHelper.accessor((divida) => nomeCategoriaPorId.get(divida.categoria_id) ?? "—", {
      id: "categoria",
      header: "Categoria",
    }),
    columnHelper.accessor("valor_parcela", {
      header: "Parcela",
      cell: (info) => formatterMoeda.format(info.getValue()),
    }),
    columnHelper.display({
      id: "parcelas",
      header: "Parcelas",
      cell: (info) =>
        `${info.row.original.parcelas_pagas}/${info.row.original.quantidade_parcelas}`,
    }),
    columnHelper.accessor("valor_restante", {
      header: "Valor restante",
      cell: (info) => formatterMoeda.format(info.getValue()),
    }),
    columnHelper.accessor("quitada", {
      header: "Status",
      cell: (info) => (
        <span
          className={
            info.getValue()
              ? "inline-block rounded-full bg-accent-soft-bg px-2.5 py-0.5 text-xs font-semibold text-accent-soft-text"
              : "inline-block rounded-full bg-warn-soft-bg px-2.5 py-0.5 text-xs font-semibold text-warn-soft-text"
          }
        >
          {info.getValue() ? "Quitada" : "Em aberto"}
        </span>
      ),
    }),
    columnHelper.accessor("ativo", {
      header: "Ativa",
      enableSorting: false,
      cell: (info) => (
        <Switch
          checked={info.getValue()}
          onCheckedChange={() => alternarAtivo(info.row.original)}
          aria-label={`Ativar ou desativar ${info.row.original.nome}`}
          disabled={atualizar.isPending}
        />
      ),
    }),
    columnHelper.display({
      id: "acoes",
      header: "",
      cell: (info) => (
        <div className="flex gap-1">
          {info.row.original.ativo && !info.row.original.quitada && (
            <button
              type="button"
              onClick={() => onQuitarAntecipadamente(info.row.original)}
              aria-label={`Quitar antecipadamente ${info.row.original.nome}`}
              className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <HandCoins className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditar(info.row.original)}
            aria-label={`Editar ${info.row.original.nome}`}
            className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Pencil className="size-4" />
          </button>
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data: dividas,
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

      <ListaCards>
        {table.getRowModel().rows.map(({ original: divida }) => (
          <CardLista
            key={divida.id}
            titulo={divida.nome}
            subtitulo={nomeCategoriaPorId.get(divida.categoria_id) ?? "—"}
            destaque={formatterMoeda.format(divida.valor_parcela)}
            campos={[
              {
                rotulo: "Parcelas",
                valor: `${divida.parcelas_pagas}/${divida.quantidade_parcelas}`,
              },
              { rotulo: "Restante", valor: formatterMoeda.format(divida.valor_restante) },
              ...(divida.essencial ? [{ rotulo: "Reserva", valor: <EssencialBadge /> }] : []),
            ]}
            acoes={
              <>
                <label className="mr-auto flex min-h-11 items-center gap-2 text-sm text-ink">
                  <Switch
                    checked={divida.ativo}
                    onCheckedChange={() => alternarAtivo(divida)}
                    aria-label={`Ativar ou desativar ${divida.nome}`}
                    disabled={atualizar.isPending}
                  />
                  Ativa
                </label>
                {divida.ativo && !divida.quitada && (
                  <AcaoCard onClick={() => onQuitarAntecipadamente(divida)}>
                    <HandCoins /> Quitar
                  </AcaoCard>
                )}
                <AcaoCard onClick={() => onEditar(divida)}>
                  <Pencil /> Editar
                </AcaoCard>
              </>
            }
          />
        ))}
      </ListaCards>
    </>
  );
}
