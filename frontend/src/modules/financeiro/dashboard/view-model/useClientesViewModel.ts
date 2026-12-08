import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { RECURSOS } from "@/lib/query-keys";
import type { FiltrosDashboard } from "../model/filtros";
import { buscarClientes, type PeriodoClientes } from "../model/clientes";

export const useClientesViewModel = (filtros: FiltrosDashboard) => {
  const { request } = useAuth();
  const [periodo, setPeriodo] = useState<PeriodoClientes>("1");
  const query = useQuery({
    queryKey: [
      RECURSOS.dashboard,
      "clientes",
      filtros.mes,
      filtros.contaBancariaId,
      filtros.centroDeCustoId,
      filtros.planoDeContaId,
      filtros.clienteId,
      periodo,
    ],
    queryFn: ({ signal }) => buscarClientes(request, filtros, periodo, signal),
  });

  return {
    dados: query.data,
    periodo,
    alterarPeriodo: setPeriodo,
    erro: query.isError
      ? "Não foi possível carregar clientes e fornecedores. Tente novamente."
      : undefined,
    carregando: query.isPending,
    tentarNovamente: () => void query.refetch(),
  };
};

export type ClientesViewModel = ReturnType<typeof useClientesViewModel>;
