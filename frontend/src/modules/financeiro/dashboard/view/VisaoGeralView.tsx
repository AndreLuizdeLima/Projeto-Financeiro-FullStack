import { Button } from "@/components/ui/button";
import type { FiltrosDashboard } from "../model/filtros";
import { useVisaoGeralViewModel } from "../view-model/useVisaoGeralViewModel";
import { BarrasView } from "./visao-geral/BarrasView";
import { EvolucaoDiariaView } from "./visao-geral/EvolucaoDiariaView";
import { IndicadoresView } from "./visao-geral/IndicadoresView";
import { Painel } from "./visao-geral/Painel";
import { ProximosVencimentosView } from "./visao-geral/ProximosVencimentosView";

export const VisaoGeralView = ({ filtros }: { filtros: FiltrosDashboard }) => {
  const vm = useVisaoGeralViewModel(filtros);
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

  return (
    <div className="flex flex-col gap-4">
      <IndicadoresView dados={dados} carregando={carregando} />
      {vm.filtroClassificacao && (
        <p className="text-xs text-muted-foreground">
          Centro de custo, plano de contas e cliente filtram receitas, despesas,
          contas e categorias. O saldo das contas bancárias não muda com esses
          filtros.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <EvolucaoDiariaView
          dados={dados}
          carregando={carregando}
          filtroBanco={vm.filtroBanco}
        />
        <Painel
          titulo="Saldo por conta"
          descricao="Onde está o dinheiro no fim do período."
          carregando={carregando}
        >
          <BarrasView
            cor="bg-blue-500"
            vazio="Nenhuma conta bancária cadastrada."
            itens={(dados?.saldosPorConta ?? []).map((c) => ({
              chave: String(c.contaBancariaId),
              rotulo: c.nome,
              valor: c.saldo,
            }))}
          />
        </Painel>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Painel
          titulo="Despesas por categoria"
          descricao="As maiores despesas do mês pelo plano de contas."
          carregando={carregando}
        >
          <BarrasView
            cor="bg-red-500"
            vazio="Nenhuma despesa no mês."
            itens={(dados?.despesasPorCategoria ?? []).map((c, i) => ({
              chave: `${c.planoDeContaId ?? "x"}-${i}`,
              rotulo: c.codigo ? `${c.codigo} · ${c.nome}` : c.nome,
              valor: c.valor,
            }))}
          />
        </Painel>
        <Painel
          titulo="Próximos vencimentos"
          descricao="Contas em aberto que vencem a partir de hoje."
          carregando={carregando}
        >
          <ProximosVencimentosView
            itens={dados?.proximosVencimentos ?? []}
            hoje={dados?.dataReferencia ?? ""}
          />
        </Painel>
      </div>
    </div>
  );
};
