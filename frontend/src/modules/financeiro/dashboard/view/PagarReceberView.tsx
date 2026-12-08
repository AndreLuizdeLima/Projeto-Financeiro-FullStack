import { Button } from "@/components/ui/button";
import type { FiltrosDashboard } from "../model/filtros";
import { dataCurta, mesCurto } from "../model/visao-geral";
import { usePagarReceberViewModel } from "../view-model/usePagarReceberViewModel";
import ContasStatusView from "./ContasStatusView";
import { AgingView } from "./pagar-receber/AgingView";
import { InadimplenciaView } from "./pagar-receber/InadimplenciaView";
import { PosicaoView } from "./pagar-receber/PosicaoView";
import { RealizadoView } from "./pagar-receber/RealizadoView";
import { VencidasView } from "./pagar-receber/VencidasView";
import { Painel } from "./visao-geral/Painel";

export const PagarReceberView = ({
  filtros,
}: {
  filtros: FiltrosDashboard;
}) => {
  const vm = usePagarReceberViewModel(filtros);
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

  const posicaoEm = dados
    ? `Posição em ${dataCurta(dados.dataReferencia)}.`
    : "";

  return (
    <div className="flex flex-col gap-4">
      <PosicaoView dados={dados} carregando={carregando} />
      {dados?.filtroBancoIgnorado && (
        <p className="text-xs text-muted-foreground">
          Contas em aberto ainda não têm conta bancária: o filtro de banco vale
          só para as contas liquidadas no mês.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Painel
          titulo="Envelhecimento das contas"
          descricao={`Contas em aberto por tempo de atraso. ${posicaoEm}`}
          carregando={carregando}
          className="lg:col-span-3"
        >
          {dados && <AgingView linhas={dados.aging} />}
        </Painel>
        <Painel
          titulo={`Liquidadas em ${dados ? mesCurto(dados.mes) : "…"}`}
          descricao="Prazo médio entre vencimento e pagamento, juros e multas."
          carregando={carregando}
          className="lg:col-span-2"
        >
          {dados && (
            <RealizadoView
              receber={dados.realizado.receber}
              pagar={dados.realizado.pagar}
            />
          )}
        </Painel>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Painel
          titulo="Inadimplência"
          descricao="Parte vencida do total a receber em aberto no fim de cada mês."
          carregando={carregando}
        >
          {dados && <InadimplenciaView pontos={dados.inadimplencia} />}
        </Painel>
        <Painel
          titulo="Maiores contas vencidas"
          descricao={`As 10 maiores contas em atraso, com juros e multa estimados até a data da posição. ${posicaoEm}`}
          carregando={carregando}
        >
          {dados && <VencidasView contas={dados.vencidas} />}
        </Painel>
      </div>
      <ContasStatusView mes={filtros.mes} />
    </div>
  );
};
