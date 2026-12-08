import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { RECURSOS } from "@/lib/query-keys";
import type { FiltrosDashboard } from "../model/filtros";
import { buscarResultado } from "../model/resultado";

export const NIVEIS_DETALHE = {
  "1": "Somente grupos",
  "2": "Até 2º nível",
  todos: "Todas as contas",
} as const;
export type NivelDetalhe = keyof typeof NIVEIS_DETALHE;

export const useResultadoViewModel = (filtros: FiltrosDashboard) => {
  const { request } = useAuth();
  const [detalhe, setDetalhe] = useState<NivelDetalhe>("todos");
  const query = useQuery({
    queryKey: [
      RECURSOS.dashboard,
      "resultado",
      filtros.mes,
      filtros.contaBancariaId,
      filtros.centroDeCustoId,
      filtros.planoDeContaId,
      filtros.clienteId,
      filtros.comparar,
    ],
    queryFn: ({ signal }) => buscarResultado(request, filtros, signal),
  });

  const nivelMaximo = detalhe === "todos" ? Infinity : Number(detalhe);
  const linhas = (query.data?.linhas ?? []).filter(
    (l) => l.tipo !== "conta" || l.nivel <= nivelMaximo,
  );
  const receitaTotal =
    query.data?.linhas.find((l) => l.chave === "grupo-3")?.total ?? "0";

  return {
    dados: query.data,
    linhas,
    receitaTotal,
    detalhe,
    alterarDetalhe: setDetalhe,
    erro: query.isError
      ? "Não foi possível carregar o resultado. Tente novamente."
      : undefined,
    carregando: query.isPending,
    tentarNovamente: () => void query.refetch(),
  };
};

export type ResultadoViewModel = ReturnType<typeof useResultadoViewModel>;
