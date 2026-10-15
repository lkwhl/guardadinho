/**
 * Erro tipado de uma chamada a um Route Handler. `status` ausente indica
 * falha de rede/conexão (a requisição nem chegou a completar) — distinção
 * usada pela política de retry do login (RF07/RNF05 da spec 001).
 */
export class HttpError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

async function requestJson<TResponse>(
  url: string,
  init?: RequestInit
): Promise<TResponse> {
  let response: Response;
  try {
    // keepalive: a ação pendente do Desfazer ainda é gravada se o app
    // fechar logo após o envio (spec 038, RF26).
    response = await fetch(url, init?.method ? { ...init, keepalive: true } : init);
  } catch {
    throw new HttpError("Falha de conexão");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new HttpError(data?.error ?? "Erro inesperado", response.status);
  }

  return data as TResponse;
}

const MAX_NETWORK_RETRIES = 5;

/**
 * Política de retry compartilhada pelas mutations de autenticação
 * (RF07 da spec 001 / RF18 da spec 020) — só tenta de novo em falha de
 * rede/conexão (sem status ou 5xx). Erros de validação ou credencial
 * (4xx) não repetem.
 */
export function retryOnNetworkFailure(failureCount: number, error: Error) {
  const status = error instanceof HttpError ? error.status : undefined;
  if (status !== undefined && status < 500) return false;
  return failureCount < MAX_NETWORK_RETRIES;
}

export function getJson<TResponse>(url: string): Promise<TResponse> {
  return requestJson<TResponse>(url);
}

export function postJson<TResponse>(
  url: string,
  body?: unknown
): Promise<TResponse> {
  return requestJson<TResponse>(url, {
    method: "POST",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function patchJson<TResponse>(
  url: string,
  body: unknown
): Promise<TResponse> {
  return requestJson<TResponse>(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function deleteJson<TResponse>(
  url: string,
  body?: unknown
): Promise<TResponse> {
  return requestJson<TResponse>(url, {
    method: "DELETE",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}
