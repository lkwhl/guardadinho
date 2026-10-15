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
import { useAtualizarFonteRenda } from "@/hooks/use-fontes-renda";
import type { IncomeSource } from "@/lib/schemas/fonte-renda.schema";

const TIPO_LABEL: Record<IncomeSource["tipo"], string> = {
  nota_fiscal: "PJ (ME)",
  mei: "MEI",
  clt: "CLT",
  outro: "Outros",
};

const TIPO_VALOR_LABEL: Record<IncomeSource["tipo_valor"], string> = {
  fixo: "Fixo",
  variavel: "Variável",
};

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface FontesRendaTableProps {
  fontesRenda: IncomeSource[];
  onEditar: (fonteRenda: IncomeSource) => void;
}

const columnHelper = createColumnHelper<IncomeSource>();

export function FontesRendaTable({ fontesRenda, onEditar }: FontesRendaTableProps) {
  const { data: categorias } = useCategorias();
  const atualizar = useAtualizarFonteRenda();
  const [sorting, setSorting] = useState<SortingState>([]);

  const nomeCategoriaPorId = useMemo(() => {
    return new Map(categorias?.map((categoria) => [categoria.id, categoria.nome]));
  }, [categorias]);

  function alternarAtivo(fonteRenda: IncomeSource) {
    atualizar.mutate(
      {
        id: fonteRenda.id,
        input: {
          nome: fonteRenda.nome,
          categoria_id: fonteRenda.categoria_id,
          tipo: fonteRenda.tipo,
          tipo_valor: fonteRenda.tipo_valor,
          valor_bruto: fonteRenda.valor_bruto,
          valor_liquido: fonteRenda.valor_liquido,
          dia_recebimento: fonteRenda.dia_recebimento,
          ativo: !fonteRenda.ativo,
        },
      },
      { onError: (error) => toast.error(error.message) }
    );
  }

  const columns = [
    columnHelper.accessor("nome", { header: "Nome" }),
    columnHelper.accessor((fonte) => nomeCategoriaPorId.get(fonte.categoria_id) ?? "—", {
      id: "categoria",
      header: "Categoria",
    }),
    columnHelper.accessor("tipo", {
      header: "Tipo",
      cell: (info) => TIPO_LABEL[info.getValue()],
    }),
    columnHelper.accessor("tipo_valor", {
      header: "Valor",
      cell: (info) => TIPO_VALOR_LABEL[info.getValue()],
    }),
    columnHelper.accessor("valor_bruto", {
      header: "Valor total da nota",
      cell: (info) => {
        if (info.row.original.tipo !== "nota_fiscal") return "—";
        return info.getValue() !== null
          ? formatterMoeda.format(info.getValue()!)
          : "Estimado pela média";
      },
    }),
    columnHelper.accessor("valor_liquido", {
      header: "Valor líquido",
      cell: (info) =>
        info.getValue() !== null ? formatterMoeda.format(info.getValue()!) : "—",
    }),
    columnHelper.accessor("dia_recebimento", { header: "Dia" }),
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
          className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Pencil className="size-4" />
        </button>
      ),
    }),
  ];

  const table = useReactTable({
    data: fontesRenda,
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
        {table.getRowModel().rows.map(({ original: fonte }) => {
          const valor = fonte.tipo === "nota_fiscal" ? fonte.valor_bruto : fonte.valor_liquido;
          return (
            <CardLista
              key={fonte.id}
              titulo={fonte.nome}
              subtitulo={`${nomeCategoriaPorId.get(fonte.categoria_id) ?? "—"} · ${TIPO_LABEL[fonte.tipo]}`}
              destaque={valor !== null ? formatterMoeda.format(valor) : undefined}
              campos={[
                { rotulo: "Valor", valor: valor !== null ? TIPO_VALOR_LABEL[fonte.tipo_valor] : "Estimado pela média" },
                { rotulo: "Dia", valor: fonte.dia_recebimento },
              ]}
              acoes={
                <>
                  <label className="mr-auto flex min-h-11 items-center gap-2 text-sm text-ink">
                    <Switch
                      checked={fonte.ativo}
                      onCheckedChange={() => alternarAtivo(fonte)}
                      aria-label={`Ativar ou desativar ${fonte.nome}`}
                      disabled={atualizar.isPending}
                    />
                    Ativa
                  </label>
                  <AcaoCard onClick={() => onEditar(fonte)}>
                    <Pencil /> Editar
                  </AcaoCard>
                </>
              }
            />
          );
        })}
      </ListaCards>
    </>
  );
}
