import { readJson } from "@/lib/http";
import type { Request } from "@/lib/paginacao";
import { FILTROS_ID, type FiltrosDashboard } from "./filtros";

export type LinhaDre = {
  chave: string;
  tipo: "grupo" | "conta" | "subtotal" | "total" | "info";
  nivel: number;
  codigo: string | null;
  nome: string;
  sinal: 1 | -1 | 0;
  valores: string[];
  total: string;
  comparacao: string | null;
};
export type ResultadoCentro = {
  centroDeCustoId: number | null;
  nome: string;
  receitas: string;
  despesas: string;
  resultado: string;
};
export type Resultado = {
  mes: string;
  meses: string[];
  comparacao: { mes: string; tipo: string } | null;
  linhas: LinhaDre[];
  centros: ResultadoCentro[];
};

export const buscarResultado = async (
  request: Request,
  filtros: FiltrosDashboard,
  signal: AbortSignal,
) => {
  const params = new URLSearchParams({ mes: filtros.mes });
  for (const id of FILTROS_ID)
    if (filtros[id] !== null) params.set(id, String(filtros[id]));
  if (filtros.comparar !== "nenhuma") params.set("comparar", filtros.comparar);
  return readJson<Resultado>(
    await request(`/dashboard/resultado?${params}`, { signal }),
  );
};

/** Participação na receita operacional total (análise vertical). */
export const analiseVertical = (valor: string, receitaTotal: string) => {
  const base = Number(receitaTotal);
  return base === 0 ? null : (Number(valor) / base) * 100;
};

export const percentual = (valor: number | null) =>
  valor === null
    ? "—"
    : `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
