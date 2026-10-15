"use client";

import { useSyncExternalStore } from "react";
import { RefreshCw, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Esqueleto no formato final do conteúdo (spec 038, RF63). */
export function Esqueleto({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-[14px] bg-divider motion-reduce:animate-none", className)}
    />
  );
}

/** Esqueleto padrão de tela de lista: destaque + linhas. */
export function EsqueletoLista({ linhas = 5 }: { linhas?: number }) {
  return (
    <div role="status" aria-label="Carregando" className="flex flex-col gap-4">
      <Esqueleto className="h-32 rounded-[20px]" />
      <div className="overflow-hidden rounded-[14px] border border-border bg-surface-card">
        {Array.from({ length: linhas }, (_, i) => (
          <div key={i} className="flex h-[68px] items-center gap-3 border-b border-divider px-4 last:border-b-0">
            <Esqueleto className="size-[26px] rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Esqueleto className="h-3.5 w-2/5 rounded-md" />
              <Esqueleto className="h-3 w-1/4 rounded-md" />
            </div>
            <Esqueleto className="h-4 w-20 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Estado vazio do DS: ícone, título, texto e ação opcional. */
export function EstadoVazio({
  icone: Icone,
  titulo,
  descricao,
  acao,
  tracejado,
  className,
}: {
  icone?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
  tracejado?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 rounded-[14px] px-6 py-8 text-center",
        tracejado ? "border border-dashed border-border-strong" : "border border-border bg-surface-card",
        className
      )}
    >
      {Icone && (
        <span className="mb-1 flex size-12 items-center justify-center rounded-full bg-surface-brand-soft text-action-tonal-text">
          <Icone className="size-6" strokeWidth={1.8} />
        </span>
      )}
      <p className="text-title-s font-semibold text-text-1">{titulo}</p>
      {descricao && <p className="max-w-xs text-body-m text-text-2 text-pretty">{descricao}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  );
}

/** Erro de carregamento com "Tentar de novo" (RF64). */
export function EstadoErro({
  conteudo,
  onTentarDeNovo,
}: {
  /** "o resumo", "as transações"… */
  conteudo: string;
  onTentarDeNovo: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-[14px] border border-border bg-surface-card px-6 py-8 text-center"
    >
      <p className="text-body-l text-text-1">Não deu para carregar {conteudo}.</p>
      <Button variant="tonal" onClick={onTentarDeNovo}>
        <RefreshCw className="size-[18px]" />
        Tentar de novo
      </Button>
    </div>
  );
}

function assinarConexao(aoMudar: () => void) {
  window.addEventListener("online", aoMudar);
  window.addEventListener("offline", aoMudar);
  return () => {
    window.removeEventListener("online", aoMudar);
    window.removeEventListener("offline", aoMudar);
  };
}

/** Banner "Sem conexão" enquanto o dispositivo está offline (RF65). */
export function BannerOffline({ atualizadoEm }: { atualizadoEm?: number }) {
  const online = useSyncExternalStore(
    assinarConexao,
    () => navigator.onLine,
    () => true
  );
  if (online) return null;

  const horario = atualizadoEm
    ? new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Sao_Paulo",
      }).format(atualizadoEm)
    : null;

  return (
    <div
      role="status"
      className="flex min-h-11 items-center gap-2.5 rounded-[14px] bg-caution-bg px-4 py-2 text-body-m font-medium text-caution"
    >
      <WifiOff className="size-[18px] shrink-0" />
      {horario ? `Sem conexão. Mostrando dados de ${horario}.` : "Sem conexão."}
    </div>
  );
}
