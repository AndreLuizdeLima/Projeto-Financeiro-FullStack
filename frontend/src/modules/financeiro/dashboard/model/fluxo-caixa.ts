import { readJson } from "@/lib/http";
import type { Request } from "@/lib/paginacao";
import { FILTROS_ID, type FiltrosDashboard } from "./filtros";

export type MesFluxo = {
  mes: string;
  entradasRealizadas: string;
  saidasRealizadas: string;
  entradasPrevistas: string;
  saidasPrevistas: string;
  resultado: string;
  saldoFinal: string | null;
  saldoProjetado: boolean;
};
export type FluxoCaixa = {
  mes: string;
  dataReferencia: string;
  projecaoDisponivel: boolean;
  saldoHoje: string;
  projecoes: { dias: number; data: string; saldo: string }[];
  vencidos: { receber: string; pagar: string };
  meses: MesFluxo[];
};

export const buscarFluxoCaixa = async (
  request: Request,
  filtros: FiltrosDashboard,
  signal: AbortSignal,
) => {
  const params = new URLSearchParams({ mes: filtros.mes });
  for (const id of FILTROS_ID)
    if (filtros[id] !== null) params.set(id, String(filtros[id]));
  return readJson<FluxoCaixa>(
    await request(`/dashboard/fluxo-caixa?${params}`, { signal }),
  );
};
