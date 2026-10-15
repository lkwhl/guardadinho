import { partesMoeda } from "@/lib/formatacao";
import { cn } from "@/lib/utils";

/** Card do DS: raio 14, borda, elevação 0. */
export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("rounded-[14px] border border-border bg-surface-card", className)}
      {...props}
    />
  );
}

/** Cabeçalho de card: título (Sans 600 17/24) + subtítulo + ação à direita. */
export function CardCabecalho({
  titulo,
  subtitulo,
  acao,
  className,
}: {
  titulo: React.ReactNode;
  subtitulo?: React.ReactNode;
  acao?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-2 pb-1 pl-4 pr-1 pt-3", className)}>
      <div className="min-w-0">
        <h2 className="text-title-s font-semibold text-text-1">{titulo}</h2>
        {subtitulo && <p className="text-[13px] leading-[18px] text-text-3">{subtitulo}</p>}
      </div>
      {acao}
    </div>
  );
}

/**
 * Destaque ("hero") do DS: superfície de marca, raio 20, círculo decorativo.
 */
export function Destaque({ className, children, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[20px] bg-surface-brand p-5 text-on-brand",
        className
      )}
      {...props}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-24 size-56 rounded-full bg-[rgb(62_139_92/0.22)]"
      />
      <div className="relative">{children}</div>
    </section>
  );
}

/** Valor principal com centavos menores (Display Serif 44/48 ou menor). */
export function ValorDestaque({
  valor,
  tamanho = "display",
  className,
}: {
  valor: number;
  tamanho?: "display" | "xl" | "l";
  className?: string;
}) {
  const { inteiro, centavos } = partesMoeda(valor);
  return (
    <p
      className={cn(
        "valor font-serif font-semibold tracking-[-0.01em]",
        tamanho === "display" && "text-display",
        tamanho === "xl" && "text-title-xl",
        tamanho === "l" && "text-title-l",
        className
      )}
    >
      {inteiro}
      <span
        className={cn(
          tamanho === "display" && "text-[28px]",
          tamanho === "xl" && "text-[20px]",
          tamanho === "l" && "text-[17px]"
        )}
      >
        {centavos}
      </span>
    </p>
  );
}

/** Coluna de número pequeno dentro de destaque/resumo ("Receita R$ …"). */
export function NumeroResumo({
  rotulo,
  valor,
  sobreMarca,
  tom = "neutro",
  className,
}: {
  rotulo: string;
  valor: React.ReactNode;
  sobreMarca?: boolean;
  tom?: "neutro" | "positivo" | "negativo";
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className={cn("text-[13px] leading-[18px]", sobreMarca ? "text-on-brand-2" : "text-text-3")}>
        {rotulo}
      </p>
      <p
        className={cn(
          "valor mt-0.5 truncate text-body-l font-semibold",
          sobreMarca ? "text-on-brand" : "text-text-1",
          !sobreMarca && tom === "positivo" && "text-positive",
          !sobreMarca && tom === "negativo" && "text-negative"
        )}
      >
        {valor}
      </p>
    </div>
  );
}
