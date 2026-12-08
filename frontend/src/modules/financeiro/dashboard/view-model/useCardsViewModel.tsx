import type { CardInfoIconProps } from "@/components/CardInfoIcon";
import { formatarMoeda } from "@/lib/utils";
import { Banknote, TrendingDown, TrendingUp } from "lucide-react";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { RECURSOS } from "@/lib/query-keys";
import { buscarDashboard } from "../model/dashboard";

export const useCardsViewModel = (mes: string) => {
  const { request } = useAuth();
  const query = useQuery({
    queryKey: [RECURSOS.dashboard, "cards", mes],
    queryFn: ({ signal }) => buscarDashboard(request, mes, signal),
  });
  const loading = query.isPending;
  const dados = query.data;

  const cardsBuild = useMemo<CardInfoIconProps[]>(
    () => [
      {
        title: "Receitas",
        value: dados ? formatarMoeda(dados.receita) : "—",
        color: "green",
        icon: <TrendingUp />,
        loading,
      },
      {
        title: "Despesas",
        value: dados ? formatarMoeda(dados.despesas) : "—",
        color: "red",
        icon: <TrendingDown />,
        loading,
      },
      {
        title: "Saldo do mês",
        value: dados ? formatarMoeda(dados.saldo) : "—",
        color: "blue",
        icon: <Banknote />,
        loading,
      },
    ],
    [dados, loading],
  );

  return {
    cardsBuild,
    error: query.isError
      ? "Não foi possível carregar os dados do mês. Tente novamente mais tarde."
      : undefined,
  };
};
