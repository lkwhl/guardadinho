import {
  BarraInferiorMobile,
  BarraSuperiorMobile,
} from "@/components/layout/navegacao-mobile";
import { Sidebar } from "@/components/layout/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col min-[980px]:flex-row">
      <Sidebar />
      <BarraSuperiorMobile />
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Abaixo de 980px, reserva o espaço da barra inferior fixa + safe area (RF11). */}
        <div className="mx-auto w-full max-w-[1180px] flex-1 p-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] min-[980px]:p-11">
          {children}
        </div>
      </main>
      <BarraInferiorMobile />
    </div>
  );
}
