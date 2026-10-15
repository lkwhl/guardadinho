import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Renderização mobile das tabelas (spec 035, RF13/RF14, ADR-003): abaixo de
 * 980px cada linha vira um card; a tabela correspondente fica
 * `hidden min-[980px]:block`. Mesmos dados e ações da tabela.
 */
function ListaCards({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={cn("space-y-3 min-[980px]:hidden", className)} {...props} />;
}

interface CampoCard {
  rotulo: string;
  valor: React.ReactNode;
}

interface CardListaProps {
  titulo: React.ReactNode;
  /** Linha secundária abaixo do título (ex.: categoria, data). */
  subtitulo?: React.ReactNode;
  /** Valor principal à direita do título (ex.: valor da transação). */
  destaque?: React.ReactNode;
  campos?: CampoCard[];
  /** Ações da linha — botões com área de toque ≥ 44px (RF19). */
  acoes?: React.ReactNode;
  /** Controle à esquerda do título (ex.: checkbox de seleção). */
  inicio?: React.ReactNode;
  className?: string;
}

function CardLista({
  titulo,
  subtitulo,
  destaque,
  campos,
  acoes,
  inicio,
  className,
}: CardListaProps) {
  return (
    <li className={cn("rounded-[14px] border border-border bg-card-bg p-4", className)}>
      <div className="flex items-start gap-3">
        {inicio}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium text-ink">{titulo}</p>
              {subtitulo && (
                <p className="mt-0.5 truncate text-[13px] text-ink-muted-text">{subtitulo}</p>
              )}
            </div>
            {destaque && (
              <div className="shrink-0 text-right text-[15px] font-semibold text-ink">
                {destaque}
              </div>
            )}
          </div>

          {campos && campos.length > 0 && (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
              {campos.map((campo) => (
                <div key={campo.rotulo} className="min-w-0">
                  <dt className="text-xs text-ink-muted-text">{campo.rotulo}</dt>
                  <dd className="truncate text-sm text-ink">{campo.valor}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {acoes && (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-divider pt-3">
          {acoes}
        </div>
      )}
    </li>
  );
}

/** Botão de ação dos cards: ícone + rótulo, 44px de altura (RF19). */
function AcaoCard({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-[10px] px-3 text-sm font-medium text-ink hover:bg-muted disabled:opacity-50 [&_svg]:size-4",
        className
      )}
      {...props}
    />
  );
}

export { ListaCards, CardLista, AcaoCard };
