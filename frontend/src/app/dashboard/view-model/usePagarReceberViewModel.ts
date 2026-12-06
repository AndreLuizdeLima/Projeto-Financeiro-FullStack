import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { RECURSOS } from "@/lib/query-keys";
import type { FiltrosDashboard } from "../model/filtros";
import { buscarPagarReceber } from "../model/pagar-receber";

export const usePagarReceberViewModel = (filtros: FiltrosDashboard) => {
  const { request } = useAuth();
  const query = useQuery({
    queryKey: [
      RECURSOS.dashboard,
      "pagar-receber",
      filtros.mes,
      filtros.contaBancariaId,
      filtros.centroDeCustoId,
      filtros.planoDeContaId,
      filtros.clienteId,
    ],
    queryFn: ({ signal }) => buscarPagarReceber(request, filtros, signal),
  });

  return {
    dados: query.data,
    erro: query.isError
      ? "Não foi possível carregar contas a pagar e a receber. Tente novamente."
      : undefined,
    carregando: query.isPending,
    tentarNovamente: () => void query.refetch(),
  };
};

export type PagarReceberViewModel = ReturnType<typeof usePagarReceberViewModel>;
