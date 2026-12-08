import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { readJson } from "@/lib/http";
import { formatarMoeda } from "@/lib/utils";
import type { Request } from "@/modules/financeiro/cadastros/model/cadastro";
import { FILTROS_ID, type FiltrosDashboard } from "./filtros";

export type Indicadores = {
  saldoContas: string;
  receitas: string;
  despesas: string;
  resultado: string;
};
export type Pendencia = { valor: string; quantidade: number };
export type PontoEvolucao = {
  data: string;
  realizado: string | null;
  projetado: string | null;
};
export type VisaoGeral = {
  mes: string;
  dataReferencia: string;
  indicadores: Indicadores;
  comparacao: (Indicadores & { mes: string; tipo: string }) | null;
  pendencias: {
    aReceber: Pendencia;
    aPagar: Pendencia;
    vencidos: Pendencia & { pagar: string; receber: string };
  };
  evolucaoSaldo: { projetado: boolean; pontos: PontoEvolucao[] };
  saldosPorConta: { contaBancariaId: number; nome: string; saldo: string }[];
  despesasPorCategoria: {
    planoDeContaId: number | null;
    codigo: string | null;
    nome: string;
    valor: string;
  }[];
  proximosVencimentos: {
    id: number;
    tipo: "PAGAR" | "RECEBER";
    descricao: string;
    clienteNome: string;
    dataVencimento: string;
    valor: string;
  }[];
};

export const buscarVisaoGeral = async (
  request: Request,
  filtros: FiltrosDashboard,
  signal: AbortSignal,
) => {
  const params = new URLSearchParams({ mes: filtros.mes });
  for (const id of FILTROS_ID)
    if (filtros[id] !== null) params.set(id, String(filtros[id]));
  if (filtros.comparar !== "nenhuma") params.set("comparar", filtros.comparar);
  return readJson<VisaoGeral>(
    await request(`/dashboard/visao-geral?${params}`, { signal }),
  );
};

export const moeda = (valor: string) => formatarMoeda(Number(valor));

export const mesCurto = (mes: string) =>
  dayjs(`${mes}-01`).locale("pt-br").format("MMM/YYYY");

export const ultimoDiaDoMes = (mes: string) =>
  dayjs(`${mes}-01`).endOf("month").format("YYYY-MM-DD");

export const dataCurta = (data: string) =>
  `${data.slice(8, 10)}/${data.slice(5, 7)}`;

export const variacao = (atual: string, anterior: string) => {
  const base = Number(anterior);
  if (base === 0) return null;
  return ((Number(atual) - base) / Math.abs(base)) * 100;
};
