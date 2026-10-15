import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { formatarMoeda } from "@/lib/formatacao";
import { cn } from "@/lib/utils";

/**
 * Linhas de lista do DS (spec 038, RF19, ADR-006): ação à esquerda (48),
 * conteúdo flexível, valor à direita; tocar a linha abre o detalhe.
 */

/** Card que agrupa linhas (raio 14, borda, sem sombra). */
export function CartaoLista({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("overflow-hidden rounded-[14px] border border-border bg-surface-card", className)}
      {...props}
    />
  );
}

/** Título de grupo acima de um CartaoLista ("Atrasadas · R$ 210,00"). */
export function CabecalhoGrupo({
  titulo,
  total,
  tom = "neutro",
  acao,
  className,
}: {
  titulo: React.ReactNode;
  total?: number;
  tom?: "neutro" | "negativo" | "atencao";
  acao?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-8 items-center justify-between gap-3 px-1", className)}>
      <h3
        className={cn(
          "text-body-m font-semibold",
          tom === "neutro" && "text-text-2",
          tom === "negativo" && "text-negative",
          tom === "atencao" && "text-caution"
        )}
      >
        {titulo}
      </h3>
      <div className="flex items-center gap-1">
        {total !== undefined && (
          <span className="valor text-body-m font-medium text-text-3">{formatarMoeda(total)}</span>
        )}
        {acao}
      </div>
    </div>
  );
}

interface LinhaListaProps {
  /** Elemento de 48px à esquerda (check, tile DIA, sigla). */
  inicio?: React.ReactNode;
  titulo: React.ReactNode;
  badge?: React.ReactNode;
  meta?: React.ReactNode;
  fim?: React.ReactNode;
  /** Conteúdo abaixo da linha principal (barra de progresso). */
  rodape?: React.ReactNode;
  apagado?: boolean;
  onClick?: () => void;
  className?: string;
}

export function LinhaLista({
  inicio,
  titulo,
  badge,
  meta,
  fim,
  rodape,
  apagado,
  onClick,
  className,
}: LinhaListaProps) {
  const corpo = (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <p
              className={cn(
                "truncate text-body-l font-medium",
                apagado ? "text-text-2" : "text-text-1"
              )}
            >
              {titulo}
            </p>
            {badge}
          </div>
          {meta && <div className="mt-0.5 truncate text-[13px] leading-[18px] text-text-3">{meta}</div>}
        </div>
        {fim}
      </div>
      {rodape}
    </>
  );

  return (
    <div
      className={cn(
        "flex min-h-[68px] items-center gap-1 border-b border-divider py-1.5 pr-4 last:border-b-0",
        inicio ? "pl-1" : "pl-4",
        className
      )}
    >
      {inicio}
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="flex min-h-14 min-w-0 flex-1 flex-col justify-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {corpo}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5">{corpo}</div>
      )}
    </div>
  );
}

/** Valor à direita da linha, com legenda opcional ("por mês", "líquido"). */
export function ValorLinha({
  valor,
  prefixo,
  legenda,
  tom = "neutro",
  apagado,
}: {
  valor: number;
  prefixo?: string;
  legenda?: string;
  tom?: "neutro" | "positivo";
  apagado?: boolean;
}) {
  return (
    <div className="shrink-0 text-right">
      <p
        className={cn(
          "valor text-body-l font-semibold",
          tom === "positivo" ? "text-positive" : apagado ? "text-text-2" : "text-text-1"
        )}
      >
        {prefixo}
        {formatarMoeda(valor)}
      </p>
      {legenda && <p className="mt-0.5 text-caption text-text-3">{legenda}</p>}
    </div>
  );
}

/** Tile "DIA 05" das contas recorrentes. */
export function TileDia({ dia }: { dia: number }) {
  return (
    <span className="ml-3 flex size-11 shrink-0 flex-col items-center justify-center rounded-[12px] bg-surface-field">
      <span className="text-[10px] leading-3 font-semibold tracking-[0.04em] text-text-3">DIA</span>
      <span className="valor text-title-s font-semibold text-text-1">{String(dia).padStart(2, "0")}</span>
    </span>
  );
}

/** Tile com sigla (PJ, CLT…) das fontes de renda. */
export function TileSigla({ sigla }: { sigla: string }) {
  return (
    <span className="ml-3 flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-info-bg text-[13px] font-semibold text-info">
      {sigla}
    </span>
  );
}

/** Tile de ícone (40px) para listas de ações e alertas. */
export function TileIcone({
  icone: Icone,
  tom = "marca",
  className,
}: {
  icone: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tom?: "marca" | "negativo" | "atencao" | "neutro" | "info";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-[12px]",
        tom === "marca" && "bg-surface-brand-soft text-action-tonal-text",
        tom === "negativo" && "bg-negative-bg text-negative",
        tom === "atencao" && "bg-caution-bg text-caution",
        tom === "neutro" && "bg-divider text-text-2",
        tom === "info" && "bg-info-bg text-info",
        className
      )}
    >
      <Icone className="size-5" strokeWidth={1.8} />
    </span>
  );
}

/** Item de lista de ações/menu: tile + título + subtítulo + chevron. */
export function ItemAcao({
  icone,
  titulo,
  subtitulo,
  onClick,
  href,
  tom = "marca",
  destrutivo,
  semChevron,
  desabilitado,
  ativo,
}: {
  icone: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  titulo: string;
  subtitulo?: string;
  onClick?: () => void;
  href?: string;
  tom?: "marca" | "negativo" | "atencao" | "neutro" | "info";
  destrutivo?: boolean;
  semChevron?: boolean;
  desabilitado?: boolean;
  ativo?: boolean;
}) {
  const conteudo = (
    <>
      <TileIcone icone={icone} tom={destrutivo ? "negativo" : tom} />
      <span className="min-w-0 flex-1 text-left">
        <span
          className={cn(
            "block truncate text-body-l font-medium",
            destrutivo ? "text-negative" : "text-text-1"
          )}
        >
          {titulo}
        </span>
        {subtitulo && (
          <span className="block truncate text-[13px] leading-[18px] text-text-3">{subtitulo}</span>
        )}
      </span>
      {!semChevron && <ChevronRight className="size-5 shrink-0 text-text-3" />}
    </>
  );
  const classes = cn(
    "flex min-h-14 w-full items-center gap-3 rounded-[14px] px-3 py-2 transition-colors hover:bg-divider",
    "focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40",
    ativo && "bg-action-tonal"
  );

  if (href) {
    return (
      <Link href={href} onClick={onClick} className={classes} aria-current={ativo ? "page" : undefined}>
        {conteudo}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={desabilitado} className={classes}>
      {conteudo}
    </button>
  );
}

/** Tabela rótulo/valor dos sheets de detalhe. */
export function LinhasDetalhe({
  linhas,
  className,
}: {
  linhas: { rotulo: string; valor: React.ReactNode; destaque?: boolean }[];
  className?: string;
}) {
  return (
    <dl className={cn("overflow-hidden rounded-[14px] border border-border", className)}>
      {linhas.map((linha) => (
        <div
          key={linha.rotulo}
          className={cn(
            "flex min-h-12 items-center justify-between gap-4 border-b border-divider px-4 py-2.5 last:border-b-0",
            linha.destaque && "bg-surface-brand-soft"
          )}
        >
          <dt className="text-body-m text-text-2">{linha.rotulo}</dt>
          <dd
            className={cn(
              "valor text-right text-body-m",
              linha.destaque ? "font-semibold text-text-1" : "font-medium text-text-1"
            )}
          >
            {linha.valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}
