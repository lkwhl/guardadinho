import {
  ConfiguracaoReservaSchema,
  type ConfiguracaoReservaInput,
} from "@/lib/schemas/configuracao-reserva.schema";
import { createClient } from "@/lib/supabase/server";

const META_PADRAO = 0.2;
const ERRO_GENERICO_MSG =
  "Não foi possível salvar a meta de reserva. Tente novamente.";

export class ConfiguracaoReservaError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ConfiguracaoReservaError";
    this.status = status;
  }
}

/** Meta de reserva do usuário (RF01, spec 010) — 20% quando ainda não configurada. */
export async function buscarConfiguracaoReserva() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new ConfiguracaoReservaError("Não autenticado", 401);
  }

  const { data, error } = await supabase
    .from("configuracao_reserva")
    .select("meta_percentual")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new ConfiguracaoReservaError(ERRO_GENERICO_MSG, 503);
  }

  return ConfiguracaoReservaSchema.parse(data ?? { meta_percentual: META_PADRAO });
}

export async function atualizarConfiguracaoReserva(input: ConfiguracaoReservaInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new ConfiguracaoReservaError("Não autenticado", 401);
  }

  const { data, error } = await supabase
    .from("configuracao_reserva")
    .upsert(
      {
        user_id: user.id,
        meta_percentual: input.meta_percentual,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    )
    .select("meta_percentual")
    .single();

  if (error) {
    throw new ConfiguracaoReservaError(ERRO_GENERICO_MSG, 503);
  }

  return ConfiguracaoReservaSchema.parse(data);
}
