"use client";

import { Archive, Pencil } from "lucide-react";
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
import { useAtualizarRegra } from "@/hooks/use-regras";
import type { RegraCasa } from "@/lib/queries/casa";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const FREQUENCIA_LABEL: Record<RegraCasa["frequencia"], string> = {
  mensal: "Mensal",
  quinzenal: "Quinzenal",
  semanal: "Semanal",
  anual: "Anual",
};

function valorRegra(regra: RegraCasa) {
  if (regra.valor === null) return "Variável";
  const valor = formatterMoeda.format(regra.valor);
  return regra.tipo_valor === "fixo" ? valor : `${valor} (estimado)`;
}

const classeAcao =
  "alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface CasaRegrasListProps {
  regras: RegraCasa[];
  onEditar: (regra: RegraCasa) => void;
}

/** Contas recorrentes da Casa com editar/desativar (spec 036, RF02/RF11). */
export function CasaRegrasList({ regras, onEditar }: CasaRegrasListProps) {
  const atualizar = useAtualizarRegra("casa");

  // Desativar = mesmo comportamento do Arquivo (spec 028).
  function desativar(regra: RegraCasa) {
    if (!window.confirm(`Desativar "${regra.nome}"? Ela vai para o Arquivo.`)) return;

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
          ativo: false,
        },
      },
      {
        onSuccess: () => toast.success("Conta desativada"),
        onError: (error) => toast.error(error.message),
      }
    );
  }

  if (regras.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">Nenhuma conta recorrente da casa.</p>
    );
  }

  return (
    <>
      <div className="hidden min-[980px]:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Frequência</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {regras.map((regra) => (
              <TableRow key={regra.id}>
                <TableCell className="font-medium">{regra.nome}</TableCell>
                <TableCell>{regra.categoria_nome}</TableCell>
                <TableCell>{valorRegra(regra)}</TableCell>
                <TableCell>{FREQUENCIA_LABEL[regra.frequencia]}</TableCell>
                <TableCell>Dia {regra.dia_vencimento}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      aria-label={`Editar ${regra.nome}`}
                      onClick={() => onEditar(regra)}
                      className={classeAcao}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Desativar ${regra.nome}`}
                      onClick={() => desativar(regra)}
                      className={classeAcao}
                    >
                      <Archive className="size-4" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ListaCards>
        {regras.map((regra) => (
          <CardLista
            key={regra.id}
            titulo={regra.nome}
            subtitulo={`${regra.categoria_nome} · ${FREQUENCIA_LABEL[regra.frequencia]} · dia ${regra.dia_vencimento}`}
            destaque={valorRegra(regra)}
            acoes={
              <>
                <AcaoCard onClick={() => desativar(regra)}>
                  <Archive /> Desativar
                </AcaoCard>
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
