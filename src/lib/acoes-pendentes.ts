import { toast } from "sonner";

/**
 * Desfazer por commit adiado (spec 038, RF24–RF27, ADR-004): a tela muda na
 * hora, o envio ao servidor espera o prazo do snackbar. "Desfazer" cancela o
 * envio; nova ação, troca de rota ou saída do app enviam a pendente na hora.
 * Uma pendente por vez — o snackbar mostra sempre a mais recente.
 */
export const PRAZO_DESFAZER_MS = 5000;

const MENSAGEM_ERRO_PADRAO = "Não deu para salvar. Tente de novo.";

export interface AcaoDesfazivel<TResultado = unknown> {
  mensagem: string;
  /** Mudança otimista na tela. */
  aplicar?: () => void;
  /** Volta a tela ao estado anterior (Desfazer ou falha no envio). */
  reverter?: () => void;
  /** Grava no servidor (Route Handler existente). */
  executar: () => Promise<TResultado>;
  aoConcluir?: (resultado: TResultado) => void;
  aoFalhar?: () => void;
  mensagemErro?: string;
}

interface Pendente {
  acao: AcaoDesfazivel;
  timer: ReturnType<typeof setTimeout>;
  toastId: string | number;
}

let pendente: Pendente | null = null;

export function agendarAcao<TResultado>(acao: AcaoDesfazivel<TResultado>) {
  if (pendente) void enviarPendente();

  acao.aplicar?.();
  const toastId = toast.success(acao.mensagem, {
    duration: PRAZO_DESFAZER_MS,
    action: { label: "Desfazer", onClick: desfazerPendente },
  });
  pendente = {
    acao: acao as AcaoDesfazivel,
    timer: setTimeout(() => void enviarPendente(), PRAZO_DESFAZER_MS),
    toastId,
  };
}

export function desfazerPendente() {
  if (!pendente) return;
  const { acao, timer, toastId } = pendente;
  pendente = null;
  clearTimeout(timer);
  toast.dismiss(toastId);
  acao.reverter?.();
}

export async function enviarPendente() {
  if (!pendente) return;
  const { acao, timer } = pendente;
  pendente = null;
  clearTimeout(timer);

  try {
    const resultado = await acao.executar();
    acao.aoConcluir?.(resultado);
  } catch {
    acao.reverter?.();
    acao.aoFalhar?.();
    toast.error(acao.mensagemErro ?? MENSAGEM_ERRO_PADRAO);
  }
}

export function temAcaoPendente() {
  return pendente !== null;
}
