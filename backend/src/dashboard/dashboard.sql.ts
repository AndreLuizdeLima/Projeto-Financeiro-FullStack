import type { DataSource } from 'typeorm';
import Big from 'big.js';

/** Filtros comuns às consultas do dashboard. */
export interface FiltrosDashboard {
  contaBancariaId?: number;
  centroDeCustoId?: number;
  planoDeContaId?: number;
  clienteId?: number;
}

/** Acumula parâmetros posicionais ($1, $2…) para as consultas SQL. */
export class Parametros {
  readonly valores: unknown[] = [];
  add(valor: unknown) {
    this.valores.push(valor);
    return `$${this.valores.length}`;
  }
}

// Receita e despesa: só lançamentos avulsos e liquidações; estornos abatem o original.
export const OPERACIONAL = `(m.origem IN ('AVULSA','LIQUIDACAO') OR (m.origem = 'ESTORNO' AND o.origem IN ('AVULSA','LIQUIDACAO')))`;
export const RECEITA = `CASE WHEN m.tipo = 'ENTRADA' AND m.origem <> 'ESTORNO' THEN m.valor WHEN m.tipo = 'SAIDA' AND m.origem = 'ESTORNO' THEN -m.valor ELSE 0 END`;
export const DESPESA = `CASE WHEN m.tipo = 'SAIDA' AND m.origem <> 'ESTORNO' THEN m.valor WHEN m.tipo = 'ENTRADA' AND m.origem = 'ESTORNO' THEN -m.valor ELSE 0 END`;
export const MOVIMENTOS_CLASSIFICADOS = `
  FROM movimentacoes m
  LEFT JOIN movimentacoes o ON o.id = m."estornoDeId"
  LEFT JOIN liquidacoes l ON l.id = m."liquidacaoId"
  LEFT JOIN contas c ON c.id = l."contaId"
  LEFT JOIN plano_de_conta p ON p.id = COALESCE(c."planoDeContaId", m."planoDeContaId")`;

export const temFiltroClassificacao = (f: FiltrosDashboard) =>
  !!(f.centroDeCustoId || f.planoDeContaId || f.clienteId);

/**
 * Condições de centro de custo, cliente e plano de contas. Em movimentações
 * (`alias = 'm'`) a classificação vem da conta liquidada, quando houver.
 * A consulta deve ter o plano de contas com o alias `p`.
 */
export function filtroClassificacao(
  f: FiltrosDashboard,
  p: Parametros,
  alias: 'm' | 'c' = 'm',
) {
  const condicoes: string[] = [];
  const campo = (nome: string) =>
    alias === 'm' ? `COALESCE(c."${nome}", m."${nome}")` : `c."${nome}"`;
  if (f.centroDeCustoId)
    condicoes.push(`${campo('centroDeCustoId')} = ${p.add(f.centroDeCustoId)}`);
  if (f.clienteId)
    condicoes.push(`${campo('clienteId')} = ${p.add(f.clienteId)}`);
  if (f.planoDeContaId) {
    // Filtra o grupo inteiro da árvore: a conta escolhida e seus descendentes.
    const grupo = `(SELECT codigo FROM plano_de_conta WHERE id = ${p.add(f.planoDeContaId)})`;
    condicoes.push(`(p.codigo = ${grupo} OR p.codigo LIKE ${grupo} || '.%')`);
  }
  return condicoes;
}

/** Movimentação que passa pela conta bancária filtrada, se houver. */
export function filtroBanco(f: FiltrosDashboard, p: Parametros) {
  if (!f.contaBancariaId) return [];
  const banco = p.add(f.contaBancariaId);
  return [`(m."contaOrigemId" = ${banco} OR m."contaDestinoId" = ${banco})`];
}

/** Variação de saldo de uma movimentação (todas as contas ou só a filtrada). */
export function deltaSaldo(f: FiltrosDashboard, p: Parametros) {
  if (!f.contaBancariaId)
    return `(CASE WHEN m."contaDestinoId" IS NOT NULL THEN m.valor ELSE 0 END) - (CASE WHEN m."contaOrigemId" IS NOT NULL THEN m.valor ELSE 0 END)`;
  const banco = p.add(f.contaBancariaId);
  return `(CASE WHEN m."contaDestinoId" = ${banco} THEN m.valor ELSE 0 END) - (CASE WHEN m."contaOrigemId" = ${banco} THEN m.valor ELSE 0 END)`;
}

/** Saldo acumulado até a data (inclusive), com todo o histórico. */
export async function saldoEm(
  db: DataSource,
  data: string,
  f: FiltrosDashboard,
) {
  const p = new Parametros();
  const delta = deltaSaldo(f, p);
  const [linha] = await db.query<{ saldo: string }[]>(
    `SELECT COALESCE(SUM(${delta}), 0)::text AS saldo
     FROM movimentacoes m WHERE m.data <= ${p.add(data)}`,
    p.valores,
  );
  return new Big(linha?.saldo ?? 0);
}

/** Contas com a última liquidação ativa (`la`) e o plano (`p`). */
export const CONTAS_ABERTAS = `
  FROM contas c
  LEFT JOIN liquidacoes la ON la."contaId" = c.id AND la."estornadaEm" IS NULL
  LEFT JOIN plano_de_conta p ON p.id = c."planoDeContaId"`;

/**
 * Contas em aberto na data `ref` (expressão SQL de data), para usar com
 * CONTAS_ABERTAS: não canceladas, sem liquidação ativa ou liquidadas depois de
 * `ref`. Em datas passadas, só as já emitidas; na posição de hoje entram também
 * as emitidas com data futura.
 */
export function abertasEm(
  ref: string,
  hoje: string,
  f: FiltrosDashboard,
  p: Parametros,
) {
  return [
    `c.situacao <> 'CANCELADA'`,
    `(la.id IS NULL OR la."dataPagamento" > ${ref})`,
    `(${ref} >= ${p.add(hoje)}::date OR c."dataEmissao" <= ${ref})`,
    ...filtroClassificacao(f, p, 'c'),
  ];
}
