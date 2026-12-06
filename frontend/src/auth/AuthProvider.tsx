import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useUserProfile } from "./useUserProfile";
import { AuthContext } from "./auth-context";
import { authSession } from "./session";
import { queryClient } from "@/lib/query-client";

export function AuthProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(
    authSession.subscribe,
    authSession.getSnapshot,
  );
  const profile = useUserProfile(state.status);
  useEffect(
    () =>
      authSession.subscribe(() => {
        // Sessão encerrada ou trocada: descarta todo o cache de dados.
        if (authSession.getSnapshot().status === "unauthenticated")
          queryClient.clear();
      }),
    [],
  );
  useEffect(() => {
    void authSession.restore();
  }, []);
  return (
    <AuthContext.Provider
      value={{
        ...state,
        ...profile,
        login: authSession.login,
        logout: authSession.logout,
        request: authSession.request,
        getGeneration: authSession.getGeneration,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
