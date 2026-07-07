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

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PjTaxConfig } from "@/lib/schemas/pj-tax-config.schema";
import { formatarDataIso } from "@/lib/utils";

const formatterPercentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 2,
});

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface HistoricoTributarioTableProps {
  historico: PjTaxConfig[];
}

const columnHelper = createColumnHelper<PjTaxConfig>();

const columns = [
  columnHelper.accessor("vigencia_inicio", {
    header: "Início",
    cell: (info) => formatarDataIso(info.getValue()),
  }),
  columnHelper.accessor("vigencia_fim", {
    header: "Fim",
    cell: (info) => {
      const valor = info.getValue();
      return valor ? formatarDataIso(valor) : "—";
    },
  }),
  columnHelper.accessor("valor_prolabore", {
    header: "Pró-labore",
    cell: (info) => formatterMoeda.format(info.getValue()),
  }),
  columnHelper.accessor("inss_percentual", {
    header: "INSS",
    cell: (info) => formatterPercentual.format(info.getValue()),
  }),
  columnHelper.accessor("simples_percentual", {
    header: "Simples Nacional",
    cell: (info) => formatterPercentual.format(info.getValue()),
  }),
];

export function HistoricoTributarioTable({ historico }: HistoricoTributarioTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "vigencia_inicio", desc: true },
  ]);

  const table = useReactTable({
    data: historico,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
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
  );
}
