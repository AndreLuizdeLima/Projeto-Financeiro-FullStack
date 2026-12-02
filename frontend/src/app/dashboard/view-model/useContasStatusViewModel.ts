import { useEffect, useState } from "react";
import { useAuth } from "@/auth/useAuth";
import {
  buscarContasStatus,
  type ContasStatusMensal,
  type ContasPorStatus,
} from "../model/dashboard";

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
  const [resultado, setResultado] = useState<{
    mes: string;
    dados?: ContasStatusMensal;
    error?: string;
  } | null>(null);
  const atual = resultado?.mes === mes ? resultado : null;

  useEffect(() => {
    const controller = new AbortController();
    buscarContasStatus(request, mes, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setResultado({ mes, dados });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setResultado({
            mes,
            error:
              "Não foi possível carregar os status das contas. Tente novamente mais tarde.",
          });
      });
    return () => controller.abort();
  }, [mes, request]);

  return {
    loading: atual === null,
    error: atual?.error,
    pagar: atual?.dados ? preparar(atual.dados.pagar) : undefined,
    receber: atual?.dados ? preparar(atual.dados.receber) : undefined,
  };
};
