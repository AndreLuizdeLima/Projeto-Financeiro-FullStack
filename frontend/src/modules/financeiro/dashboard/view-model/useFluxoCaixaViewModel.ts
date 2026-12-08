import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { RECURSOS } from "@/lib/query-keys";
import type { FiltrosDashboard } from "../model/filtros";
import { buscarFluxoCaixa } from "../model/fluxo-caixa";

export const useFluxoCaixaViewModel = (filtros: FiltrosDashboard) => {
  const { request } = useAuth();
  const query = useQuery({
    queryKey: [
      RECURSOS.dashboard,
      "fluxo-caixa",
      filtros.mes,
      filtros.contaBancariaId,
      filtros.centroDeCustoId,
      filtros.planoDeContaId,
      filtros.clienteId,
    ],
    queryFn: ({ signal }) => buscarFluxoCaixa(request, filtros, signal),
  });

  return {
    dados: query.data,
    erro: query.isError
      ? "Não foi possível carregar o fluxo de caixa. Tente novamente."
      : undefined,
    carregando: query.isPending,
    filtroClassificacao:
      filtros.centroDeCustoId !== null ||
      filtros.planoDeContaId !== null ||
      filtros.clienteId !== null,
    tentarNovamente: () => void query.refetch(),
  };
};

export type FluxoCaixaViewModel = ReturnType<typeof useFluxoCaixaViewModel>;
