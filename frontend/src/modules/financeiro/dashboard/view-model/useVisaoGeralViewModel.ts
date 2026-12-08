import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { RECURSOS } from "@/lib/query-keys";
import type { FiltrosDashboard } from "../model/filtros";
import { buscarVisaoGeral } from "../model/visao-geral";

export const useVisaoGeralViewModel = (filtros: FiltrosDashboard) => {
  const { request } = useAuth();
  const query = useQuery({
    queryKey: [
      RECURSOS.dashboard,
      "visao-geral",
      filtros.mes,
      filtros.contaBancariaId,
      filtros.centroDeCustoId,
      filtros.planoDeContaId,
      filtros.clienteId,
      filtros.comparar,
    ],
    queryFn: ({ signal }) => buscarVisaoGeral(request, filtros, signal),
  });

  return {
    dados: query.data,
    erro: query.isError
      ? "Não foi possível carregar a visão geral. Tente novamente."
      : undefined,
    carregando: query.isPending,
    filtroBanco: filtros.contaBancariaId !== null,
    filtroClassificacao:
      filtros.centroDeCustoId !== null ||
      filtros.planoDeContaId !== null ||
      filtros.clienteId !== null,
    tentarNovamente: () => void query.refetch(),
  };
};

export type VisaoGeralViewModel = ReturnType<typeof useVisaoGeralViewModel>;
