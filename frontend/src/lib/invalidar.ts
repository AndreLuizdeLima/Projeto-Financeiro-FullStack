import type { QueryClient } from "@tanstack/react-query";
import { RECURSOS } from "@/lib/query-keys";

// Contas, movimentações e saldos alimentam o dashboard e uns aos outros.
export const invalidarFinanceiro = (queryClient: QueryClient) =>
  Promise.all(
    [
      RECURSOS.contas,
      RECURSOS.movimentacoes,
      RECURSOS.contaBancaria,
      RECURSOS.dashboard,
    ].map((recurso) => queryClient.invalidateQueries({ queryKey: [recurso] })),
  );
