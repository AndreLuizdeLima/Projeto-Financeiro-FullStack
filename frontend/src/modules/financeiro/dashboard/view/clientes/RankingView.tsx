import { dataCurta, moeda } from "../../model/visao-geral";
import type { Ranking } from "../../model/clientes";
import { percentual } from "../../model/resultado";

const Variacao = ({
  variacao,
  maiorEhMelhor,
}: {
  variacao: number | null;
  maiorEhMelhor: boolean;
}) => {
  if (variacao === null)
    return <span className="text-muted-foreground">Novo no período</span>;
  const subiu = variacao > 0;
  const bom = variacao === 0 || subiu === maiorEhMelhor;
  return (
    <span className={bom ? "text-green-700" : "text-red-700"}>
      {subiu ? "▲" : variacao < 0 ? "▼" : "•"}{" "}
      {Math.abs(variacao).toLocaleString("pt-BR", {
        maximumFractionDigits: 1,
      })}
      %
    </span>
  );
};

export const RankingView = ({
  ranking,
  cor,
  vazio,
  semContraparte,
  maiorEhMelhor,
  inicioAnterior,
  fimAnterior,
}: {
  ranking: Ranking;
  cor: string;
  vazio: string;
  semContraparte: string;
  maiorEhMelhor: boolean;
  inicioAnterior: string;
  fimAnterior: string;
}) => {
  if (ranking.itens.length === 0)
    return <p className="py-8 text-sm text-muted-foreground">{vazio}</p>;
  const maximo = Math.max(...ranking.itens.map((i) => Number(i.valor)), 1);
  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-3">
        {ranking.itens.map((item, posicao) => (
          <li key={item.clienteId} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="w-5 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                  {posicao + 1}.
                </span>
                <span className="truncate font-medium" title={item.nome}>
                  {item.nome}
                </span>
              </span>
              <span className="shrink-0 font-medium tabular-nums">
                {moeda(item.valor)}
              </span>
            </div>
            <div className="ml-7 h-2 rounded-full bg-muted" aria-hidden="true">
              <div
                className={`h-2 rounded-full ${cor}`}
                style={{
                  width: `${Math.max((Number(item.valor) / maximo) * 100, 2)}%`,
                }}
              />
            </div>
            <div className="ml-7 flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
              <span>
                {percentual(item.participacao)} do total ·{" "}
                {item.quantidade === 1
                  ? "1 lançamento"
                  : `${item.quantidade} lançamentos`}
              </span>
              <span
                title={`Comparado a ${dataCurta(inicioAnterior)} a ${dataCurta(fimAnterior)}: ${moeda(item.valorAnterior)}`}
              >
                <Variacao
                  variacao={item.variacao}
                  maiorEhMelhor={maiorEhMelhor}
                />
              </span>
            </div>
          </li>
        ))}
      </ol>
      {(ranking.demais.contrapartes > 0 ||
        Number(ranking.semContraparte) !== 0) && (
        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
          {ranking.demais.contrapartes > 0 && (
            <>
              <dt>
                Demais ({ranking.demais.contrapartes}{" "}
                {ranking.demais.contrapartes === 1 ? "outro" : "outros"})
              </dt>
              <dd className="text-right tabular-nums">
                {moeda(ranking.demais.valor)}
              </dd>
            </>
          )}
          {Number(ranking.semContraparte) !== 0 && (
            <>
              <dt>{semContraparte}</dt>
              <dd className="text-right tabular-nums">
                {moeda(ranking.semContraparte)}
              </dd>
            </>
          )}
        </dl>
      )}
    </div>
  );
};
