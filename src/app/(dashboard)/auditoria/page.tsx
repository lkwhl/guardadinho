import { History } from "lucide-react";

export default function AuditoriaPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-border bg-card-bg px-6 py-24 text-center">
      <div className="mb-[18px] flex size-[52px] items-center justify-center rounded-full bg-accent-soft-bg">
        <History className="size-6 text-accent" strokeWidth={1.8} />
      </div>
      <p className="mb-2 font-serif text-xl font-semibold text-ink">
        Auditoria chega em breve
      </p>
      <p className="max-w-[360px] text-sm text-ink-muted-text">
        O histórico de alterações nos seus dados vai morar aqui, com a mesma
        transparência do resto do app.
      </p>
    </div>
  );
}
