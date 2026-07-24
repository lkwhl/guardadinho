/**
 * Casca visual compartilhada pelas telas de autenticação deslogadas
 * (login, cadastro, esqueci senha, definir nova senha) — extraída da
 * spec 001 para não duplicar o painel decorativo em cada nova página
 * (spec 020).
 */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-full flex-1 grid-cols-1 min-[980px]:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[radial-gradient(circle_at_20%_20%,#1B3D28_0%,#14301F_45%,#0E241A_100%)] p-14 min-[980px]:flex">
        <div className="pointer-events-none absolute -left-40 -top-40 size-[520px] rounded-full border border-white/[0.08]" />
        <div className="pointer-events-none absolute -bottom-24 left-28 size-[360px] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-16 bottom-16 size-[220px] rounded-full bg-gold/[0.14]" />

        <span className="relative font-serif text-[26px] font-semibold tracking-[0.2px] text-bg">
          Guardadinho
        </span>

        <div className="relative max-w-[420px]">
          <p className="mb-4 font-serif text-[34px] leading-[1.28] text-bg">
            Guardar um pouco todo mês, com clareza sobre o que vem depois.
          </p>
          <p className="text-[15px] leading-[1.6] text-nav-inactive">
            Seu dinheiro, suas regras — projetado mês a mês, sem surpresas.
          </p>
        </div>

        <div className="relative text-[13px] text-nav-inactive/80">© 2026 Guardadinho</div>
      </div>

      <div className="flex items-center justify-center bg-card-bg px-4 py-12">
        {children}
      </div>
    </div>
  );
}
