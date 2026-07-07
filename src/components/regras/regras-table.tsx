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
import { ArrowUpDown, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCategorias } from "@/hooks/use-categorias";
import { useAtualizarRegra } from "@/hooks/use-regras";
import type { RecurringRule } from "@/lib/schemas/regra.schema";

const TIPO_VALOR_LABEL: Record<RecurringRule["tipo_valor"], string> = {
  fixo: "Fixo",
  variavel: "Variável",
};

const FREQUENCIA_LABEL: Record<RecurringRule["frequencia"], string> = {
  mensal: "Mensal",
  quinzenal: "Quinzenal",
  semanal: "Semanal",
  anual: "Anual",
};

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface RegrasTableProps {
  regras: RecurringRule[];
  onEditar: (regra: RecurringRule) => void;
}

const columnHelper = createColumnHelper<RecurringRule>();

export function RegrasTable({ regras, onEditar }: RegrasTableProps) {
  const { data: categorias } = useCategorias();
  const atualizar = useAtualizarRegra();
  const [sorting, setSorting] = useState<SortingState>([]);

  const nomeCategoriaPorId = useMemo(() => {
    return new Map(categorias?.map((categoria) => [categoria.id, categoria.nome]));
  }, [categorias]);

  function alternarAtivo(regra: RecurringRule) {
    atualizar.mutate(
      {
        id: regra.id,
        input: {
          categoria_id: regra.categoria_id,
          nome: regra.nome,
          tipo_valor: regra.tipo_valor,
          valor_fixo: regra.valor_fixo,
          dia_vencimento: regra.dia_vencimento,
          frequencia: regra.frequencia,
          data_inicio: regra.data_inicio,
          data_fim: regra.data_fim,
          ativo: !regra.ativo,
        },
      },
      { onError: (error) => toast.error(error.message) }
    );
  }

  const columns = [
    columnHelper.accessor("nome", { header: "Nome" }),
    columnHelper.accessor((regra) => nomeCategoriaPorId.get(regra.categoria_id) ?? "—", {
      id: "categoria",
      header: "Categoria",
    }),
    columnHelper.accessor("tipo_valor", {
      header: "Tipo",
      cell: (info) => TIPO_VALOR_LABEL[info.getValue()],
    }),
    columnHelper.accessor("valor_fixo", {
      header: "Valor",
      cell: (info) =>
        info.getValue() !== null
          ? formatterMoeda.format(info.getValue()!)
          : "Estimado pela média",
    }),
    columnHelper.accessor("dia_vencimento", { header: "Dia" }),
    columnHelper.accessor("frequencia", {
      header: "Frequência",
      cell: (info) => FREQUENCIA_LABEL[info.getValue()],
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
        <button
          type="button"
          onClick={() => onEditar(info.row.original)}
          aria-label={`Editar ${info.row.original.nome}`}
          className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Pencil className="size-4" />
        </button>
      ),
    }),
  ];

  const table = useReactTable({
    data: regras,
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
