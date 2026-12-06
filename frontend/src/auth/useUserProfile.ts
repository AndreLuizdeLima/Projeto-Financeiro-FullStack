import { useQuery } from "@tanstack/react-query";
import type { AuthState } from "./session";
import { authSession } from "./session";
import { buscarPerfil } from "./user-profile";
import { chaves } from "@/lib/query-keys";

export function useUserProfile(status: AuthState["status"]) {
  const { data, isPending, isError } = useQuery({
    queryKey: chaves.perfil,
    queryFn: ({ signal }) => buscarPerfil(authSession.request, signal),
    enabled: status === "authenticated",
  });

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
