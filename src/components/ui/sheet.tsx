"use client";

import * as React from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Bottom sheet do DS (spec 038, ADR-006) sobre `<dialog>` nativo — foco,
 * Esc e backdrop resolvidos pelo navegador.
 * - `auto`: sobe da borda inferior, raio 28 no topo, até 92% da altura.
 * - `cheia`: formulário em tela cheia (padrão "O teclado não esconde nada").
 * ≥980px os dois viram diálogo centrado (ADR-008).
 */
interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tamanho?: "auto" | "cheia";
  /** Nome acessível quando não há `SheetCabecalho` com título. */
  rotulo?: string;
  className?: string;
  children: React.ReactNode;
}

const SheetContext = React.createContext<{ fechar: () => void; tituloId: string }>({
  fechar: () => {},
  tituloId: "",
});

export function useSheet() {
  return React.useContext(SheetContext);
}

function Sheet({ open, onOpenChange, tamanho = "auto", rotulo, className, children }: SheetProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const tituloId = React.useId();
  // Mantém o conteúdo montado durante a animação de saída (240ms).
  const [montado, setMontado] = React.useState(open);
  if (open && !montado) setMontado(true);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (open) return;
    const timer = setTimeout(() => setMontado(false), 240);
    return () => clearTimeout(timer);
  }, [open]);

  const contexto = React.useMemo(
    () => ({ fechar: () => onOpenChange(false), tituloId }),
    [onOpenChange, tituloId]
  );

  return (
    <dialog
      ref={dialogRef}
      aria-label={rotulo}
      aria-labelledby={rotulo ? undefined : tituloId}
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        // Clique no backdrop nativo chega com o próprio <dialog> como alvo.
        if (event.target === dialogRef.current) onOpenChange(false);
      }}
      className={cn(
        "sheet m-0 w-full max-w-full overflow-hidden bg-surface-raised p-0 text-text-1 shadow-3",
        tamanho === "auto" &&
          "mt-auto max-h-[92dvh] rounded-t-[28px] pb-[env(safe-area-inset-bottom)]",
        tamanho === "cheia" &&
          "mt-2 h-[calc(100dvh-0.5rem)] max-h-none rounded-t-[28px] pb-[env(safe-area-inset-bottom)]",
        "min-[980px]:m-auto min-[980px]:h-auto min-[980px]:max-h-[calc(100dvh-4rem)] min-[980px]:max-w-[520px] min-[980px]:rounded-[20px] min-[980px]:pb-0",
        className
      )}
    >
      <SheetContext.Provider value={contexto}>
        {montado && (
          <div
            className={cn(
              "flex max-h-[inherit] flex-col",
              tamanho === "cheia" && "h-full min-[980px]:max-h-[calc(100dvh-4rem)]"
            )}
          >
            {tamanho === "auto" && (
              <div aria-hidden className="flex shrink-0 justify-center pt-3 min-[980px]:hidden">
                <span className="h-1 w-8 rounded-full bg-border-strong" />
              </div>
            )}
            {children}
          </div>
        )}
      </SheetContext.Provider>
    </dialog>
  );
}

/**
 * Cabeçalho padrão: título (Serif 20/26) + fechar à direita. Em tela cheia,
 * fechar à esquerda e a ação de texto ("Salvar") à direita.
 */
function SheetCabecalho({
  titulo,
  subtitulo,
  acao,
  variante = "auto",
  className,
}: {
  titulo: React.ReactNode;
  subtitulo?: React.ReactNode;
  acao?: React.ReactNode;
  variante?: "auto" | "cheia";
  className?: string;
}) {
  const { fechar, tituloId } = useSheet();
  const botaoFechar = (
    <button
      type="button"
      onClick={fechar}
      aria-label="Fechar"
      className="flex size-12 shrink-0 items-center justify-center rounded-full text-text-2 hover:bg-divider"
    >
      <X className="size-[22px]" />
    </button>
  );

  if (variante === "cheia") {
    return (
      <div className={cn("flex h-14 shrink-0 items-center gap-1 px-1", className)}>
        {botaoFechar}
        <h2 id={tituloId} className="min-w-0 flex-1 truncate font-serif text-title-m font-semibold">
          {titulo}
        </h2>
        {acao}
      </div>
    );
  }

  return (
    <div className={cn("flex shrink-0 items-start gap-2 pb-2 pl-5 pr-1 pt-2", className)}>
      <div className="min-w-0 flex-1 pt-2.5">
        <h2 id={tituloId} className="font-serif text-title-m font-semibold">
          {titulo}
        </h2>
        {subtitulo && <p className="mt-0.5 text-body-m text-text-3">{subtitulo}</p>}
      </div>
      {acao}
      {botaoFechar}
    </div>
  );
}

/** Área rolável do sheet. */
function SheetCorpo({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5", className)}
      {...props}
    />
  );
}

/** Rodapé fixo com a ação principal (acima do teclado — RF39). */
function SheetRodape({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex shrink-0 gap-2 border-t border-divider bg-surface-raised px-5 pb-4 pt-3 [&>*]:flex-1",
        className
      )}
      {...props}
    />
  );
}

export { Sheet, SheetCabecalho, SheetCorpo, SheetRodape };
