import { useEffect, useState, useSyncExternalStore } from "react";
import type { AuthState } from "./session";
import { authSession } from "./session";
import { buscarPerfil } from "./user-profile";
import { chaves } from "@/lib/query-keys";

export function useUserProfile(status: AuthState["status"]) {
  const generation = useSyncExternalStore(
    authSession.subscribe,
    authSession.getGeneration,
  );
  const [resultado, setResultado] = useState<{
    generation: number;
    user?: UserProfile;
    error?: string;
  } | null>(null);

  const partes = data?.nome.trim().split(/\s+/) ?? [];
  const userInitials = partes.length
    ? `${partes[0][0]}${partes.length > 1 ? partes[partes.length - 1][0] : ""}`.toLocaleUpperCase(
        "pt-BR",
      )
    : "?";

  return {
    user: data,
    userLoading: status === "authenticated" && isPending,
    userError: isError ? "Não foi possível carregar seu perfil." : undefined,
    userInitials,
  };
}
