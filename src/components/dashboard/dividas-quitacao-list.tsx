import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DividaComStatus } from "@/lib/queries/dividas";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const MESES_ABREVIADOS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function formatarMesLabel(mesReferencia: string) {
  const [ano, mes] = mesReferencia.split("-");
  return `${MESES_ABREVIADOS[Number(mes) - 1]}/${ano}`;
}

interface DividasQuitacaoListProps {
  dividas: DividaComStatus[];
}

/** Dívidas ativas e ainda não quitadas (RF07, RF08, spec 009) — motiva quitar mais rápido. */
export function DividasQuitacaoList({ dividas }: DividasQuitacaoListProps) {
  const pendentes = dividas.filter((divida) => divida.ativo && !divida.quitada);

  if (pendentes.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma dívida ativa pendente de quitação.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nome</TableHead>
          <TableHead>Valor restante</TableHead>
          <TableHead>Parcelas</TableHead>
          <TableHead>Quitação projetada</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {pendentes.map((divida) => (
          <TableRow key={divida.id}>
            <TableCell>{divida.nome}</TableCell>
            <TableCell>{formatterMoeda.format(divida.valor_restante)}</TableCell>
            <TableCell>
              {divida.parcelas_pagas}/{divida.quantidade_parcelas}
            </TableCell>
            <TableCell>{formatarMesLabel(divida.data_quitacao_projetada)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
