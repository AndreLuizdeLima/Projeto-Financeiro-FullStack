import { ApiError } from "@/lib/http";

const SESSAO = new Set(["Sessão encerrada.", "Sessão alterada."]);

export const mensagemDeErro = (
  error: unknown,
  fallback = "Não foi possível concluir a solicitação.",
) => (error instanceof Error && error.message ? error.message : fallback);

export const erroDeSessao = (error: unknown) =>
  error instanceof Error && SESSAO.has(error.message);

export const erroDeCliente = (error: unknown) =>
  error instanceof ApiError && error.status >= 400 && error.status < 500;
