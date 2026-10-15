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
import { ArrowUpDown, Check, Trash2 } from "lucide-react";
import { toast } from "sonner";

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
import { useDividas } from "@/hooks/use-dividas";
import { useRegras } from "@/hooks/use-regras";
import { useExcluirAvulsa, useExcluirTransacao } from "@/hooks/use-transacoes";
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

const ORIGEM_LABEL: Record<Transacao["origem"], string> = {
  manual: "Manual",
  gerado: "Gerado",
};

function StatusBadge({ pago }: { pago: boolean }) {
  return (
    <span
      className={
        pago
          ? "inline-block rounded-full bg-accent-soft-bg px-2.5 py-0.5 text-xs font-semibold text-accent-soft-text"
          : "inline-block rounded-full bg-warn-soft-bg px-2.5 py-0.5 text-xs font-semibold text-warn-soft-text"
      }
    >
      {pago ? "Pago" : "Projetado"}
    </span>
  );
}

interface TransacoesTableProps {
  transacoes: Transacao[];
  onConfirmar: (transacao: Transacao) => void;
}

const columnHelper = createColumnHelper<Transacao>();

export function TransacoesTable({ transacoes, onConfirmar }: TransacoesTableProps) {
  const { data: categorias } = useCategorias();
  const { data: regras } = useRegras();
  const { data: dividas } = useDividas();
  const excluirGerada = useExcluirTransacao();
  const excluirAvulsa = useExcluirAvulsa();
  const [sorting, setSorting] = useState<SortingState>([{ id: "data", desc: false }]);

  const nomeCategoriaPorId = useMemo(() => {
    return new Map(categorias?.map((categoria) => [categoria.id, categoria.nome]));
  }, [categorias]);

  const nomeRegraPorId = useMemo(() => {
    return new Map(regras?.map((regra) => [regra.id, regra.nome]));
  }, [regras]);

  const nomeDividaPorId = useMemo(() => {
    return new Map(dividas?.map((divida) => [divida.id, divida.nome]));
  }, [dividas]);

  function nomeOrigem(t: Transacao) {
    return (
      (t.recurring_rule_id && nomeRegraPorId.get(t.recurring_rule_id)) ||
      (t.divida_id && nomeDividaPorId.get(t.divida_id)) ||
      t.descricao ||
      null
    );
  }

  function handleExcluir(transacao: Transacao) {
    if (!window.confirm("Excluir esta transação?")) return;

    // Avulsas (origem manual, spec 036) têm endpoint próprio.
    const excluir = transacao.origem === "manual" ? excluirAvulsa : excluirGerada;
    excluir.mutate(transacao.id, {
      onSuccess: () => toast.success("Transação excluída"),
      onError: (error) => toast.error(error.message),
    });
  }

  const columns = [
    columnHelper.accessor("data", {
      header: "Data",
      cell: (info) => formatarDataIso(info.getValue()),
    }),
    columnHelper.accessor((t) => nomeCategoriaPorId.get(t.categoria_id) ?? "—", {
      id: "categoria",
      header: "Categoria",
    }),
    columnHelper.accessor((t) => nomeOrigem(t) ?? "—", {
      id: "recorrencia_divida",
      header: "Descrição",
    }),
    columnHelper.accessor("tipo", {
      header: "Tipo",
      cell: (info) => TIPO_LABEL[info.getValue()],
    }),
    columnHelper.accessor("valor", {
      header: "Valor",
      cell: (info) => (
        <span
          className={
            info.getValue() >= 0
              ? "font-semibold text-accent-soft-text"
              : "font-semibold text-ink"
          }
        >
          {formatterMoeda.format(info.getValue())}
        </span>
      ),
    }),
    columnHelper.accessor("valor_liquido", {
      header: "Valor líquido",
      cell: (info) => {
        const valor = info.getValue();
        return valor !== null ? formatterMoeda.format(valor) : "—";
      },
    }),
    columnHelper.accessor("origem", {
      header: "Origem",
      cell: (info) => ORIGEM_LABEL[info.getValue()],
    }),
    columnHelper.accessor("pago", {
      header: "Status",
      cell: (info) => <StatusBadge pago={info.getValue()} />,
    }),
    columnHelper.display({
      id: "acoes",
      header: "",
      cell: (info) => {
        const transacao = info.row.original;
        if (transacao.pago) return null;

        return (
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => onConfirmar(transacao)}
              aria-label="Confirmar pagamento"
              className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Check className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => handleExcluir(transacao)}
              aria-label="Excluir transação"
              className="alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        );
      },
    }),
  ];

  const table = useReactTable({
    data: transacoes,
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
        {table.getRowModel().rows.map(({ original: transacao }) => (
          <CardLista
            key={transacao.id}
            titulo={nomeOrigem(transacao) ?? nomeCategoriaPorId.get(transacao.categoria_id) ?? "—"}
            subtitulo={`${formatarDataIso(transacao.data)} · ${TIPO_LABEL[transacao.tipo]} · ${
              nomeCategoriaPorId.get(transacao.categoria_id) ?? "—"
            }`}
            destaque={formatterMoeda.format(transacao.valor)}
            campos={[
              { rotulo: "Status", valor: <StatusBadge pago={transacao.pago} /> },
              { rotulo: "Origem", valor: ORIGEM_LABEL[transacao.origem] },
              ...(transacao.valor_liquido !== null
                ? [{ rotulo: "Valor líquido", valor: formatterMoeda.format(transacao.valor_liquido) }]
                : []),
            ]}
            acoes={
              transacao.pago ? undefined : (
                <>
                  <AcaoCard onClick={() => handleExcluir(transacao)} className="text-destructive">
                    <Trash2 /> Excluir
                  </AcaoCard>
                  <AcaoCard onClick={() => onConfirmar(transacao)}>
                    <Check /> Confirmar
                  </AcaoCard>
                </>
              )
            }
          />
        ))}
      </ListaCards>
    </>
  );
}
