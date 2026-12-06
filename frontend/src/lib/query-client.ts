import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { erroDeCliente, erroDeSessao, mensagemDeErro } from "@/lib/erros";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: { erroInline?: boolean };
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache(),
  mutationCache: new MutationCache({
    onError: (error, _v, _c, mutation) => {
      if (mutation.meta?.erroInline || erroDeSessao(error)) return;
      toast.add({
        type: "error",
        title: "Erro",
        description: mensagemDeErro(error),
      });
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (tentativas, error) =>
        !erroDeCliente(error) && !erroDeSessao(error) && tentativas < 1,
    },
    mutations: { retry: false },
  },
});
