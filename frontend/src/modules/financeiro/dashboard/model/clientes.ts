import { readJson } from "@/lib/http";
import type { Request } from "@/lib/paginacao";
import { FILTROS_ID, type FiltrosDashboard } from "./filtros";

export const PERIODOS_CLIENTES = {
  "1": "Mês selecionado",
  "3": "Últimos 3 meses",
  "6": "Últimos 6 meses",
  "12": "Últimos 12 meses",
} as const;
export type PeriodoClientes = keyof typeof PERIODOS_CLIENTES;

export type ItemRanking = {
  clienteId: number;
  nome: string;
  valor: string;
  quantidade: number;
  participacao: number | null;
  valorAnterior: string;
  variacao: number | null;
};
export type Ranking = {
  total: string;
  contrapartes: number;
  semContraparte: string;
  itens: ItemRanking[];
  demais: { valor: string; contrapartes: number };
  concentracaoTop5: number | null;
};
export type EmAbertoContraparte = {
  clienteId: number;
  nome: string;
  emAberto: string;
  vencido: string;
  quantidade: number;
  maiorAtraso: number;
};
export type Clientes = {
  mes: string;
  periodo: number;
  inicio: string;
  fim: string;
  inicioAnterior: string;
  fimAnterior: string;
  dataReferencia: string;
  filtroBancoIgnorado: boolean;
  clientes: Ranking;
  fornecedores: Ranking;
  devedores: EmAbertoContraparte[];
  credores: EmAbertoContraparte[];
};

export const buscarClientes = async (
  request: Request,
  filtros: FiltrosDashboard,
  periodo: PeriodoClientes,
  signal: AbortSignal,
) => {
  const params = new URLSearchParams({ mes: filtros.mes, periodo });
  for (const id of FILTROS_ID)
    if (filtros[id] !== null) params.set(id, String(filtros[id]));
  return readJson<Clientes>(
    await request(`/dashboard/clientes?${params}`, { signal }),
  );
};
