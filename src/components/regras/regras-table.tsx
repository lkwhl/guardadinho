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

/** Marca itens da reserva mínima (spec 037, RF02). */
function EssencialBadge() {
  return (
    <span className="inline-block rounded-full bg-accent-soft-bg px-2 py-0.5 text-[11px] font-semibold text-accent-soft-text">
      Essencial
    </span>
  );
}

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
          valor_estimado: regra.valor_estimado,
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
    columnHelper.accessor("nome", {
      header: "Nome",
      cell: (info) => (
        <span className="flex items-center gap-2">
          {info.getValue()}
          {info.row.original.essencial && <EssencialBadge />}
        </span>
      ),
    }),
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
          className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
        {table.getRowModel().rows.map(({ original: regra }) => (
          <CardLista
            key={regra.id}
            titulo={regra.nome}
            subtitulo={`${nomeCategoriaPorId.get(regra.categoria_id) ?? "—"} · ${TIPO_VALOR_LABEL[regra.tipo_valor]}`}
            destaque={
              regra.valor_fixo !== null ? formatterMoeda.format(regra.valor_fixo) : undefined
            }
            campos={[
              { rotulo: "Dia", valor: regra.dia_vencimento },
              ...(regra.essencial ? [{ rotulo: "Reserva", valor: <EssencialBadge /> }] : []),
              { rotulo: "Frequência", valor: FREQUENCIA_LABEL[regra.frequencia] },
              ...(regra.valor_fixo === null
                ? [{ rotulo: "Valor", valor: "Estimado pela média" }]
                : []),
            ]}
            acoes={
              <>
                <label className="mr-auto flex min-h-11 items-center gap-2 text-sm text-ink">
                  <Switch
                    checked={regra.ativo}
                    onCheckedChange={() => alternarAtivo(regra)}
                    aria-label={`Ativar ou desativar ${regra.nome}`}
                    disabled={atualizar.isPending}
                  />
                  Ativa
                </label>
                <AcaoCard onClick={() => onEditar(regra)}>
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
