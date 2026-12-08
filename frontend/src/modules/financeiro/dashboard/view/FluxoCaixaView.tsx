import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FiltrosDashboard } from "../model/filtros";
import { moeda } from "../model/visao-geral";
import { useFluxoCaixaViewModel } from "../view-model/useFluxoCaixaViewModel";
import { GraficoFluxoView } from "./fluxo-caixa/GraficoFluxoView";
import { ProjecoesView } from "./fluxo-caixa/ProjecoesView";
import { TabelaFluxoView } from "./fluxo-caixa/TabelaFluxoView";
import { Painel } from "./visao-geral/Painel";

export const FluxoCaixaView = ({
  filtros,
  selecionarMes,
}: {
  filtros: FiltrosDashboard;
  selecionarMes: (mes: string) => void;
}) => {
  const vm = useFluxoCaixaViewModel(filtros);
  const { dados, carregando } = vm;

  if (vm.erro)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center gap-3 rounded-xl border p-6 text-sm text-destructive"
      >
        {vm.erro}
        <Button type="button" variant="outline" onClick={vm.tentarNovamente}>
          Tentar novamente
        </Button>
      </div>
    );

  const vencidos =
    dados &&
    (Number(dados.vencidos.receber) !== 0 ||
      Number(dados.vencidos.pagar) !== 0);

  return (
    <div className="flex flex-col gap-4">
      <ProjecoesView dados={dados} carregando={carregando} />
      {vencidos && (
        <p
          role="note"
          className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-800"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            Há contas vencidas em aberto: {moeda(dados.vencidos.receber)} a
            receber e {moeda(dados.vencidos.pagar)} a pagar. Elas ficam fora da
            projeção porque não têm data prevista de pagamento.
          </span>
        </p>
      )}
      {vm.filtroClassificacao && (
        <p className="text-xs text-muted-foreground">
          Centro de custo, plano de contas e cliente filtram entradas e saídas.
          Saldo e projeções consideram todas as contas da empresa.
        </p>
      )}
      <Painel
        titulo="Entradas, saídas e saldo por mês"
        descricao="Realizado até hoje e previsto pelas contas em aberto, de 5 meses antes a 6 meses depois do período selecionado."
        carregando={carregando}
      >
        {dados && (
          <GraficoFluxoView meses={dados.meses} mesSelecionado={filtros.mes} />
        )}
      </Painel>
      <Painel
        titulo="Fluxo mensal"
        descricao="Clique em um mês para torná-lo o período selecionado."
        carregando={carregando}
      >
        {dados && (
          <TabelaFluxoView
            meses={dados.meses}
            mesSelecionado={filtros.mes}
            mesAtual={dados.dataReferencia.slice(0, 7)}
            selecionarMes={selecionarMes}
          />
        )}
      </Painel>
    </div>
  );
};
