import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { RECURSOS } from "@/lib/query-keys";
import { buscarEvolucaoSaldo } from "../model/dashboard";

export const useEvolucaoSaldoViewModel = (mes: string) => {
  const { request } = useAuth();
  const query = useQuery({
    queryKey: [RECURSOS.dashboard, "evolucao-saldo", mes],
    queryFn: ({ signal }) => buscarEvolucaoSaldo(request, mes, signal),
  });

  return {
    dados: query.data,
    error: query.isError
      ? "Não foi possível carregar a evolução do saldo. Tente novamente mais tarde."
      : undefined,
    loading: query.isPending,
  };
};
