import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { RECURSOS } from "@/lib/query-keys";
import { buscarContasStatus, type ContasPorStatus } from "../model/dashboard";

const categorias = [
  { chave: "pendentes", nome: "Pendentes", cor: "#d97706" },
  { chave: "quitadas", nome: "Quitadas", cor: "#16a34a" },
  { chave: "vencidas", nome: "Vencidas", cor: "#dc2626" },
  { chave: "canceladas", nome: "Canceladas", cor: "#64748b" },
] as const;

const preparar = (grupo: ContasPorStatus) => ({
  total: grupo.total,
  series: categorias.map(({ chave, nome, cor }) => ({
    name: nome,
    value: grupo[chave],
    itemStyle: { color: cor },
  })),
});

export type DadosDonutContas = ReturnType<typeof preparar>;

export const useContasStatusViewModel = (mes: string) => {
  const { request } = useAuth();
  const query = useQuery({
    queryKey: [RECURSOS.dashboard, "contas-status", mes],
    queryFn: ({ signal }) => buscarContasStatus(request, mes, signal),
  });

  return {
    loading: query.isPending,
    error: query.isError
      ? "Não foi possível carregar os status das contas. Tente novamente mais tarde."
      : undefined,
    pagar: query.data ? preparar(query.data.pagar) : undefined,
    receber: query.data ? preparar(query.data.receber) : undefined,
  };
};
