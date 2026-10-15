import { History } from "lucide-react";

import { AppBar } from "@/components/ui/app-bar";
import { EstadoVazio } from "@/components/ui/estados";

export default function AuditoriaPage() {
  return (
    <>
      <AppBar titulo="Auditoria" />
      <div className="pb-6 pt-2">
        <EstadoVazio
          icone={History}
          titulo="Auditoria chega em breve"
          descricao="O histórico de alterações nos seus dados vai morar aqui, com a mesma transparência do resto do app."
          className="py-16"
        />
      </div>
    </>
  );
}
