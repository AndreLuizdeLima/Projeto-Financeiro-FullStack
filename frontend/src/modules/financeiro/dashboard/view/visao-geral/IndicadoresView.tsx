import type { ReactNode } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Landmark,
  Scale,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import CardInfoIcon from "@/components/CardInfoIcon";
import {
  dataCurta,
  ultimoDiaDoMes,
  mesCurto,
  moeda,
  variacao,
  type Indicadores,
  type VisaoGeral,
} from "../../model/visao-geral";

const Variacao = ({
  atual,
  anterior,
  mes,
  maiorEhMelhor = true,
}: {
  atual: string;
  anterior: string;
  mes: string;
  maiorEhMelhor?: boolean;
}) => {
  const pct = variacao(atual, anterior);
  if (pct === null) return <>Sem base em {mesCurto(mes)}</>;
  const subiu = pct > 0;
  const bom = pct === 0 || subiu === maiorEhMelhor;
  return (
    <>
      <span className={bom ? "text-green-700" : "text-red-700"}>
        {subiu ? "▲" : pct < 0 ? "▼" : "•"}{" "}
        {Math.abs(pct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
      </span>{" "}
      vs {mesCurto(mes)}
    </>
  );
};

const CardLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link
    to={to}
    className="block rounded-xl outline-none transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    {children}
  </Link>
);

export const IndicadoresView = ({
  dados,
  carregando,
}: {
  dados?: VisaoGeral;
  carregando: boolean;
}) => {
  const ind = dados?.indicadores;
  const comp = dados?.comparacao;
  const detalhe = (campo: keyof Indicadores, maiorEhMelhor = true) =>
    ind && comp ? (
      <Variacao
        atual={ind[campo]}
        anterior={comp[campo]}
        mes={comp.mes}
        maiorEhMelhor={maiorEhMelhor}
      />
    ) : undefined;
  const valor = (v?: string) => (v === undefined ? "—" : moeda(v));
  const resultadoNegativo = ind ? Number(ind.resultado) < 0 : false;
  const pend = dados?.pendencias;
  const fimMes = dados ? dataCurta(ultimoDiaDoMes(dados.mes)) : "";

  return (
    <section aria-label="Indicadores do mês" className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CardInfoIcon
          title="Saldo em contas"
          value={valor(ind?.saldoContas)}
          color="blue"
          icon={<Landmark />}
          loading={carregando}
          detail={
            detalhe("saldoContas") ??
            (dados && `Posição em ${dataCurta(fimDoPeriodo(dados))}`)
          }
        />
        <CardInfoIcon
          title="Receitas"
          value={valor(ind?.receitas)}
          color="green"
          icon={<TrendingUp />}
          loading={carregando}
          detail={detalhe("receitas")}
        />
        <CardInfoIcon
          title="Despesas"
          value={valor(ind?.despesas)}
          color="red"
          icon={<TrendingDown />}
          loading={carregando}
          detail={detalhe("despesas", false)}
        />
        <CardInfoIcon
          title="Resultado do mês"
          value={valor(ind?.resultado)}
          color={resultadoNegativo ? "red" : "green"}
          icon={<Scale />}
          loading={carregando}
          detail={detalhe("resultado") ?? "Receitas menos despesas"}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <CardLink to="/contas-a-receber">
          <CardInfoIcon
            title="A receber no mês"
            value={valor(pend?.aReceber.valor)}
            color="green"
            icon={<ArrowDownToLine />}
            loading={carregando}
            detail={
              pend &&
              `${quantidade(pend.aReceber.quantidade)} em aberto até ${fimMes}`
            }
          />
        </CardLink>
        <CardLink to="/contas-a-pagar">
          <CardInfoIcon
            title="A pagar no mês"
            value={valor(pend?.aPagar.valor)}
            color="red"
            icon={<ArrowUpFromLine />}
            loading={carregando}
            detail={
              pend &&
              `${quantidade(pend.aPagar.quantidade)} em aberto até ${fimMes}`
            }
          />
        </CardLink>
        <CardLink to="/contas-a-pagar">
          <CardInfoIcon
            title="Vencidos"
            value={valor(pend?.vencidos.valor)}
            color="amber"
            icon={<AlertTriangle />}
            loading={carregando}
            detail={
              pend &&
              `${quantidade(pend.vencidos.quantidade)} · ${moeda(pend.vencidos.pagar)} a pagar · ${moeda(pend.vencidos.receber)} a receber`
            }
          />
        </CardLink>
      </div>
    </section>
  );
};

const quantidade = (n: number) => (n === 1 ? "1 conta" : `${n} contas`);

const fimDoPeriodo = (dados: VisaoGeral) => {
  const pontos = dados.evolucaoSaldo.pontos.filter((p) => p.realizado !== null);
  return pontos.at(-1)?.data ?? dados.dataReferencia;
};
