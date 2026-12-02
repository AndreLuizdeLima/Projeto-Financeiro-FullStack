import { readJson } from "@/lib/http";

export interface UserProfile {
  id: number;
  nome: string;
  email: string;
}

export async function buscarPerfil(
  request: (path: string, init?: RequestInit) => Promise<Response>,
  signal: AbortSignal,
): Promise<UserProfile> {
  const response = await request("/users/me", { signal });
  const perfil = await readJson<UserProfile>(response);
  if (
    !perfil ||
    !Number.isSafeInteger(perfil.id) ||
    perfil.id <= 0 ||
    typeof perfil.nome !== "string" ||
    !perfil.nome.trim() ||
    typeof perfil.email !== "string" ||
    !perfil.email.trim()
  )
    throw new Error("Resposta inválida do servidor.");
  return { id: perfil.id, nome: perfil.nome, email: perfil.email };
}
