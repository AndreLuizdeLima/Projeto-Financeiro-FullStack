import { useEffect, useState, useSyncExternalStore } from "react";
import type { AuthState } from "./session";
import { authSession } from "./session";
import { buscarPerfil, type UserProfile } from "./user-profile";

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

  useEffect(
    () =>
      authSession.subscribe(() => {
        if (authSession.getSnapshot().status !== "authenticated")
          setResultado(null);
      }),
    [],
  );

  useEffect(() => {
    if (status !== "authenticated") return;
    const controller = new AbortController();
    buscarPerfil(authSession.request, controller.signal)
      .then((user) => {
        if (
          !controller.signal.aborted &&
          authSession.getGeneration() === generation
        )
          setResultado({ generation, user });
      })
      .catch(() => {
        if (
          !controller.signal.aborted &&
          authSession.getGeneration() === generation
        )
          setResultado({
            generation,
            error: "Não foi possível carregar seu perfil.",
          });
      });
    return () => controller.abort();
  }, [status, generation]);

  const atual =
    status === "authenticated" && resultado?.generation === generation
      ? resultado
      : null;
  const partes = atual?.user?.nome.trim().split(/\s+/) ?? [];
  const userInitials = partes.length
    ? `${partes[0][0]}${partes.length > 1 ? partes[partes.length - 1][0] : ""}`.toLocaleUpperCase(
        "pt-BR",
      )
    : "?";

  return {
    user: atual?.user,
    userLoading: status === "authenticated" && atual === null,
    userError: atual?.error,
    userInitials,
  };
}
