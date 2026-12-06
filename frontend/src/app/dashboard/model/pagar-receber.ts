import { readJson } from "@/lib/http";
import type { Request } from "@/lib/paginacao";
import { FILTROS_ID, type FiltrosDashboard } from "./filtros";

export type TipoConta = "PAGAR" | "RECEBER";
export type PosicaoTipo = {
  emAberto: string;
  quantidade: number;
  vencido: string;
  quantidadeVencida: number;
  aVencer30: string;
};
export type ValorQuantidade = { valor: string; quantidade: number };
export type LinhaAging = {
  chave: string;
  rotulo: string;
  receber: ValorQuantidade;
  pagar: ValorQuantidade;
};
export type PontoInadimplencia = {
  mes: string;
  dataReferencia: string;
  emAberto: string;
  vencido: string;
  percentual: number | null;
};
export type RealizadoTipo = {
  quantidade: number;
  valor: string;
  prazoMedio: number | null;
  percentualEmDia: number | null;
  juros: string;
  multa: string;
};
export type ContaVencida = {
  id: number;
  tipo: TipoConta;
  descricao: string;
  clienteNome: string;
  dataVencimento: string;
  diasAtraso: number;
  valor: string;
  encargosEstimados: string;
};
export type PagarReceber = {
  mes: string;
  dataReferencia: string;
  filtroBancoIgnorado: boolean;
  posicao: { receber: PosicaoTipo; pagar: PosicaoTipo };
  aging: LinhaAging[];
  inadimplencia: PontoInadimplencia[];
  realizado: { receber: RealizadoTipo; pagar: RealizadoTipo };
  vencidas: ContaVencida[];
};

export const buscarPagarReceber = async (
  request: Request,
  filtros: FiltrosDashboard,
  signal: AbortSignal,
) => {
  const params = new URLSearchParams({ mes: filtros.mes });
  for (const id of FILTROS_ID)
    if (filtros[id] !== null) params.set(id, String(filtros[id]));
  return readJson<PagarReceber>(
    await request(`/dashboard/pagar-receber?${params}`, { signal }),
  );
};

export const quantidadeContas = (n: number) =>
  n === 1 ? "1 conta" : `${n} contas`;

/** Prazo médio em texto: "3,5 dias de atraso", "2 dias antes" ou "no vencimento". */
export const prazoEmTexto = (dias: number | null) => {
  if (dias === null) return "—";
  const abs = Math.abs(dias).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  });
  const unidade = Math.abs(dias) === 1 ? "dia" : "dias";
  if (dias === 0) return "No vencimento";
  return dias > 0 ? `${abs} ${unidade} de atraso` : `${abs} ${unidade} antes`;
};
