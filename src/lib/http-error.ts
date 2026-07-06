/**
 * Erro tipado de uma chamada a um Route Handler. `status` ausente indica
 * falha de rede/conexão (a requisição nem chegou a completar) — distinção
 * usada pela política de retry do login (RF07/RNF05).
 */
export class HttpError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export async function postJson<TResponse>(
  url: string,
  body?: unknown
): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new HttpError("Falha de conexão");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new HttpError(data?.error ?? "Erro inesperado", response.status);
  }

  return data as TResponse;
}
