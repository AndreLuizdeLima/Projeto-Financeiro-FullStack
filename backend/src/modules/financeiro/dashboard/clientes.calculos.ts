import Big from 'big.js';

/** Períodos do ranking, em meses terminando no mês selecionado. */
export const PERIODOS_CLIENTES = [1, 3, 6, 12] as const;
export type PeriodoClientes = (typeof PERIODOS_CLIENTES)[number];

export interface ValorContraparte {
  clienteId: number | null;
  nome: string | null;
  valor: string;
  quantidade: number;
}

export interface ItemRanking {
  clienteId: number;
  nome: string;
  valor: string;
  quantidade: number;
  /** Participação no total do período, em %. */
  participacao: number | null;
  valorAnterior: string;
  /** Variação contra o período anterior de mesmo tamanho, em %; nula sem base. */
  variacao: number | null;
}

export interface Ranking {
  total: string;
  /** Quantidade de contrapartes com movimento no período. */
  contrapartes: number;
  /** Valor sem cliente ou fornecedor informado. */
  semContraparte: string;
  itens: ItemRanking[];
  /** Soma das contrapartes fora do top. */
  demais: { valor: string; contrapartes: number };
  /** Participação das 5 maiores no total, em %. */
  concentracaoTop5: number | null;
}

const pct = (parte: Big, total: Big) =>
  total.eq(0) ? null : Number(parte.div(total).times(100).toFixed(1));

/**
 * Ordena as contrapartes pelo valor do período e calcula participação,
 * variação contra o período anterior e concentração.
 */
export function montarRanking(
  atual: ValorContraparte[],
  anterior: ValorContraparte[],
  limite: number,
): Ranking {
  const total = atual.reduce((s, l) => s.plus(l.valor), new Big(0));
  const semContraparte = atual
    .filter((l) => l.clienteId === null)
    .reduce((s, l) => s.plus(l.valor), new Big(0));
  const ordenados = atual
    .filter((l) => l.clienteId !== null && !new Big(l.valor).eq(0))
    .sort(
      (a, b) =>
        new Big(b.valor).cmp(a.valor) ||
        (a.nome ?? '').localeCompare(b.nome ?? ''),
    );
  const itens = ordenados.slice(0, limite).map((l) => {
    const valor = new Big(l.valor);
    const ant = new Big(
      anterior.find((a) => a.clienteId === l.clienteId)?.valor ?? 0,
    );
    return {
      clienteId: l.clienteId!,
      nome: l.nome ?? '',
      valor: valor.toFixed(2),
      quantidade: Number(l.quantidade),
      participacao: pct(valor, total),
      valorAnterior: ant.toFixed(2),
      variacao: ant.eq(0)
        ? null
        : Number(valor.minus(ant).div(ant.abs()).times(100).toFixed(1)),
    };
  });
  const resto = ordenados.slice(limite);
  const top5 = ordenados
    .slice(0, 5)
    .reduce((s, l) => s.plus(l.valor), new Big(0));
  return {
    total: total.toFixed(2),
    contrapartes: ordenados.length,
    semContraparte: semContraparte.toFixed(2),
    itens,
    demais: {
      valor: resto.reduce((s, l) => s.plus(l.valor), new Big(0)).toFixed(2),
      contrapartes: resto.length,
    },
    concentracaoTop5: pct(top5, total),
  };
}
