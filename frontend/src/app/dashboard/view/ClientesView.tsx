import { Building2, Crown, TrendingDown, TrendingUp } from "lucide-react";
import CardInfoIcon from "@/components/CardInfoIcon";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FiltrosDashboard } from "../model/filtros";
import {
  PERIODOS_CLIENTES,
  type PeriodoClientes,
  type Ranking,
} from "../model/clientes";
import { percentual } from "../model/resultado";
import { dataCurta, moeda } from "../model/visao-geral";
import { useClientesViewModel } from "../view-model/useClientesViewModel";
import { EmAbertoView } from "./clientes/EmAbertoView";
import { RankingView } from "./clientes/RankingView";
import { Painel } from "./visao-geral/Painel";

const resumo = (r: Ranking, singular: string, plural: string) =>
  `${r.contrapartes} ${r.contrapartes === 1 ? singular : plural}` +
  (r.concentracaoTop5 === null || r.contrapartes <= 5
    ? ""
    : ` · 5 maiores: ${percentual(r.concentracaoTop5)}`);

export const ClientesView = ({ filtros }: { filtros: FiltrosDashboard }) => {
  const vm = useClientesViewModel(filtros);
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

  const maiorCliente = dados?.clientes.itens[0];
  const maiorFornecedor = dados?.fornecedores.itens[0];
  const posicaoEm = dados
    ? `Posição em ${dataCurta(dados.dataReferencia)}.`
    : "";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-56 flex-col gap-2">
          <Label htmlFor="clientes-periodo">Período dos rankings</Label>
          <Select
            items={PERIODOS_CLIENTES}
            value={vm.periodo}
            onValueChange={(valor) => {
              if (valor && valor in PERIODOS_CLIENTES)
                vm.alterarPeriodo(valor as PeriodoClientes);
            }}
          >
            <SelectTrigger id="clientes-periodo" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PERIODOS_CLIENTES).map(([valor, texto]) => (
                <SelectItem key={valor} value={valor}>
                  {texto}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {dados && (
          <p className="text-xs text-muted-foreground">
            De {dataCurta(dados.inicio)} a {dataCurta(dados.fim)}, comparado com{" "}
            {dataCurta(dados.inicioAnterior)} a {dataCurta(dados.fimAnterior)}.
            Regime de caixa, sem Ativo e Passivo.
          </p>
        )}
      </div>

      <section
        aria-label="Indicadores de clientes e fornecedores"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <CardInfoIcon
          title="Recebido de clientes"
          value={dados ? moeda(dados.clientes.total) : "—"}
          color="green"
          icon={<TrendingUp />}
          loading={carregando}
          detail={dados && resumo(dados.clientes, "cliente", "clientes")}
        />
        <CardInfoIcon
          title="Pago a fornecedores"
          value={dados ? moeda(dados.fornecedores.total) : "—"}
          color="red"
          icon={<TrendingDown />}
          loading={carregando}
          detail={
            dados && resumo(dados.fornecedores, "fornecedor", "fornecedores")
          }
        />
        <CardInfoIcon
          title="Maior cliente"
          value={maiorCliente?.nome ?? "—"}
          color="blue"
          icon={<Crown />}
          loading={carregando}
          detail={
            maiorCliente &&
            `${moeda(maiorCliente.valor)} · ${percentual(maiorCliente.participacao)} do recebido`
          }
        />
        <CardInfoIcon
          title="Maior fornecedor"
          value={maiorFornecedor?.nome ?? "—"}
          color="gray"
          icon={<Building2 />}
          loading={carregando}
          detail={
            maiorFornecedor &&
            `${moeda(maiorFornecedor.valor)} · ${percentual(maiorFornecedor.participacao)} do pago`
          }
        />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Painel
          titulo="Maiores clientes"
          descricao="Receitas recebidas por cliente, com a variação sobre o período anterior."
          carregando={carregando}
        >
          {dados && (
            <RankingView
              ranking={dados.clientes}
              cor="bg-green-500"
              vazio="Nenhum recebimento de cliente no período."
              semContraparte="Recebimentos sem cliente"
              maiorEhMelhor
              inicioAnterior={dados.inicioAnterior}
              fimAnterior={dados.fimAnterior}
            />
          )}
        </Painel>
        <Painel
          titulo="Maiores fornecedores"
          descricao="Despesas pagas por fornecedor, incluindo juros e multas."
          carregando={carregando}
        >
          {dados && (
            <RankingView
              ranking={dados.fornecedores}
              cor="bg-red-500"
              vazio="Nenhum pagamento a fornecedor no período."
              semContraparte="Pagamentos sem fornecedor"
              maiorEhMelhor={false}
              inicioAnterior={dados.inicioAnterior}
              fimAnterior={dados.fimAnterior}
            />
          )}
        </Painel>
      </div>

      {dados?.filtroBancoIgnorado && (
        <p className="text-xs text-muted-foreground">
          Contas em aberto ainda não têm conta bancária: o filtro de banco não
          se aplica aos valores em aberto.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Painel
          titulo="Maiores devedores"
          descricao={`Clientes com mais valor a receber em aberto. ${posicaoEm}`}
          carregando={carregando}
        >
          {dados && (
            <EmAbertoView
              itens={dados.devedores}
              vazio="Nenhum valor a receber em aberto."
            />
          )}
        </Painel>
        <Painel
          titulo="Maiores credores"
          descricao={`Fornecedores com mais valor a pagar em aberto. ${posicaoEm}`}
          carregando={carregando}
        >
          {dados && (
            <EmAbertoView
              itens={dados.credores}
              vazio="Nenhum valor a pagar em aberto."
            />
          )}
        </Painel>
      </div>
    </div>
  );
};
