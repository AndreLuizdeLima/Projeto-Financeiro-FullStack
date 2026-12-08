import PageMovimentacoes from "@/modules/financeiro/movimentacoes/PageMovimentacoes";
import PageCentroDeCusto from "@/modules/financeiro/centros-de-custo/PageCentroDeCusto";
import PagePlanoDeContas from "@/modules/financeiro/plano-de-contas/PagePlanoDeContas";
import PageFormaRecebimento from "@/modules/financeiro/formas-de-recebimento/PageFormaRecebimento";
import PageCliente from "@/modules/financeiro/clientes/PageCliente";
import PageContaBancaria from "@/modules/financeiro/contas-bancarias/PageContaBancaria";
import PageDashboard from "@/modules/financeiro/dashboard/PageDashboard";
import PageContasPagar from "@/modules/financeiro/contas/PageContasPagar";
import PageContasReceber from "@/modules/financeiro/contas/PageContasReceber";
import type { RouteObject } from "react-router";

export const financeiroRoutes: RouteObject[] = [
  { path: "movimentacoes", element: <PageMovimentacoes /> },
  { path: "contas-a-pagar", element: <PageContasPagar /> },
  { path: "contas-a-receber", element: <PageContasReceber /> },
  { path: "centros-de-custo", element: <PageCentroDeCusto /> },
  { path: "plano-de-contas", element: <PagePlanoDeContas /> },
  { path: "formas-de-recebimento", element: <PageFormaRecebimento /> },
  { path: "clientes", element: <PageCliente /> },
  { path: "contas-bancarias", element: <PageContaBancaria /> },
  {
    index: true,
    element: <PageDashboard />,
  },
];
