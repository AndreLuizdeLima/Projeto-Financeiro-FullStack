import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import Big from 'big.js';
import { hoje as hojeFinanceiro } from '@/financeiro/financeiro.utils';
import type {
  Comparacao,
  VisaoGeralQueryDto,
} from './dto/visao-geral-query.dto';
import {
  agruparCategorias,
  deslocarMes,
  diaAnterior,
  montarEvolucao,
  primeiroDia,
  ultimoDia,
  type CategoriaDespesa,
  type PontoEvolucao,
} from './visao-geral.calculos';

type Filtros = Omit<VisaoGeralQueryDto, 'mes' | 'comparar'>;

export interface Indicadores {
  saldoContas: string;
  receitas: string;
  despesas: string;
  resultado: string;
}
export interface Pendencia {
  valor: string;
  quantidade: number;
}
export interface VisaoGeral {
  mes: string;
  dataReferencia: string;
  indicadores: Indicadores;
  comparacao: (Indicadores & { mes: string; tipo: Comparacao }) | null;
  pendencias: {
    aReceber: Pendencia;
    aPagar: Pendencia;
    vencidos: Pendencia & { pagar: string; receber: string };
  };
  evolucaoSaldo: { projetado: boolean; pontos: PontoEvolucao[] };
  saldosPorConta: { contaBancariaId: number; nome: string; saldo: string }[];
  despesasPorCategoria: CategoriaDespesa[];
  proximosVencimentos: {
    id: number;
    tipo: 'PAGAR' | 'RECEBER';
    descricao: string;
    clienteNome: string;
    dataVencimento: string;
    valor: string;
  }[];
}

class Parametros {
  readonly valores: unknown[] = [];
  add(valor: unknown) {
    this.valores.push(valor);
    return `$${this.valores.length}`;
  }
}

const OPERACIONAL = `(m.origem IN ('AVULSA','LIQUIDACAO') OR (m.origem = 'ESTORNO' AND o.origem IN ('AVULSA','LIQUIDACAO')))`;
const RECEITA = `CASE WHEN m.tipo = 'ENTRADA' AND m.origem <> 'ESTORNO' THEN m.valor WHEN m.tipo = 'SAIDA' AND m.origem = 'ESTORNO' THEN -m.valor ELSE 0 END`;
const DESPESA = `CASE WHEN m.tipo = 'SAIDA' AND m.origem <> 'ESTORNO' THEN m.valor WHEN m.tipo = 'ENTRADA' AND m.origem = 'ESTORNO' THEN -m.valor ELSE 0 END`;
const MOVIMENTOS_CLASSIFICADOS = `
  FROM movimentacoes m
  LEFT JOIN movimentacoes o ON o.id = m."estornoDeId"
  LEFT JOIN liquidacoes l ON l.id = m."liquidacaoId"
  LEFT JOIN contas c ON c.id = l."contaId"
  LEFT JOIN plano_de_conta p ON p.id = COALESCE(c."planoDeContaId", m."planoDeContaId")`;

@Injectable()
export class VisaoGeralService {
  constructor(private readonly db: DataSource) {}

  async visaoGeral(dto: VisaoGeralQueryDto): Promise<VisaoGeral> {
    const hoje = hojeFinanceiro();
    const filtros: Filtros = {
      contaBancariaId: dto.contaBancariaId,
      centroDeCustoId: dto.centroDeCustoId,
      planoDeContaId: dto.planoDeContaId,
      clienteId: dto.clienteId,
    };
    const comparar = dto.comparar ?? 'nenhuma';
    const mesComparacao =
      comparar === 'anterior'
        ? deslocarMes(dto.mes, -1)
        : comparar === 'ano-anterior'
          ? deslocarMes(dto.mes, -12)
          : null;

    const [
      indicadores,
      comparacao,
      pendencias,
      evolucaoSaldo,
      saldosPorConta,
      despesasPorCategoria,
      proximosVencimentos,
    ] = await Promise.all([
      this.indicadores(dto.mes, filtros, hoje),
      mesComparacao
        ? this.indicadores(mesComparacao, filtros, hoje)
        : Promise.resolve(null),
      this.pendencias(dto.mes, filtros, hoje),
      this.evolucao(dto.mes, filtros, hoje),
      this.saldosPorConta(dto.mes, filtros, hoje),
      this.despesasPorCategoria(dto.mes, filtros),
      this.proximosVencimentos(filtros, hoje),
    ]);

    return {
      mes: dto.mes,
      dataReferencia: hoje,
      indicadores,
      comparacao:
        comparacao && mesComparacao
          ? { ...comparacao, mes: mesComparacao, tipo: comparar }
          : null,
      pendencias,
      evolucaoSaldo,
      saldosPorConta,
      despesasPorCategoria,
      proximosVencimentos,
    };
  }

  private dataSaldo(mes: string, hoje: string) {
    const fim = ultimoDia(mes);
    return fim < hoje ? fim : hoje;
  }

  private filtroClassificacao(f: Filtros, p: Parametros, alias = 'm') {
    const condicoes: string[] = [];
    const campo = (nome: string) =>
      alias === 'm'
        ? `COALESCE(c."${nome}", m."${nome}")`
        : `${alias}."${nome}"`;
    if (f.centroDeCustoId)
      condicoes.push(
        `${campo('centroDeCustoId')} = ${p.add(f.centroDeCustoId)}`,
      );
    if (f.clienteId)
      condicoes.push(`${campo('clienteId')} = ${p.add(f.clienteId)}`);
    if (f.planoDeContaId) {
      const grupo = `(SELECT codigo FROM plano_de_conta WHERE id = ${p.add(f.planoDeContaId)})`;
      condicoes.push(`(p.codigo = ${grupo} OR p.codigo LIKE ${grupo} || '.%')`);
    }
    return condicoes;
  }

  private async saldoEm(data: string, f: Filtros) {
    const p = new Parametros();
    const fim = p.add(data);
    const banco = f.contaBancariaId ? p.add(f.contaBancariaId) : null;
    const entrada = banco
      ? `m."contaDestinoId" = ${banco}`
      : `m."contaDestinoId" IS NOT NULL`;
    const saida = banco
      ? `m."contaOrigemId" = ${banco}`
      : `m."contaOrigemId" IS NOT NULL`;
    const [linha] = await this.db.query<{ saldo: string }[]>(
      `SELECT COALESCE(SUM(CASE WHEN ${entrada} THEN m.valor ELSE 0 END) - SUM(CASE WHEN ${saida} THEN m.valor ELSE 0 END), 0)::text AS saldo
       FROM movimentacoes m WHERE m.data <= ${fim}`,
      p.valores,
    );
    return new Big(linha?.saldo ?? 0);
  }

  private async indicadores(
    mes: string,
    f: Filtros,
    hoje: string,
  ): Promise<Indicadores> {
    const p = new Parametros();
    const condicoes = [
      `m.data BETWEEN ${p.add(primeiroDia(mes))} AND ${p.add(ultimoDia(mes))}`,
      OPERACIONAL,
      ...this.filtroClassificacao(f, p),
    ];
    if (f.contaBancariaId) {
      const banco = p.add(f.contaBancariaId);
      condicoes.push(
        `(m."contaOrigemId" = ${banco} OR m."contaDestinoId" = ${banco})`,
      );
    }
    const [[totais], saldo] = await Promise.all([
      this.db.query<{ receitas: string; despesas: string }[]>(
        `SELECT COALESCE(SUM(${RECEITA}), 0)::text AS receitas,
                COALESCE(SUM(${DESPESA}), 0)::text AS despesas
         ${MOVIMENTOS_CLASSIFICADOS}
         WHERE ${condicoes.join(' AND ')}`,
        p.valores,
      ),
      this.saldoEm(this.dataSaldo(mes, hoje), f),
    ]);
    const receitas = new Big(totais?.receitas ?? 0);
    const despesas = new Big(totais?.despesas ?? 0);
    return {
      saldoContas: saldo.toFixed(2),
      receitas: receitas.toFixed(2),
      despesas: despesas.toFixed(2),
      resultado: receitas.minus(despesas).toFixed(2),
    };
  }

  private async pendencias(mes: string, f: Filtros, hoje: string) {
    const p = new Parametros();
    const pHoje = p.add(hoje);
    const inicio = p.add(primeiroDia(mes) > hoje ? primeiroDia(mes) : hoje);
    const fim = p.add(ultimoDia(mes));
    const condicoes = [
      `c.situacao = 'ABERTA'`,
      ...this.filtroClassificacao(f, p, 'c'),
    ];
    const linhas = await this.db.query<
      {
        grupo: string;
        tipo: 'PAGAR' | 'RECEBER';
        valor: string;
        quantidade: number;
      }[]
    >(
      `SELECT grupo, tipo, SUM(valor)::text AS valor, COUNT(*)::int AS quantidade FROM (
         SELECT c.tipo, c."valorOriginal" AS valor,
           CASE WHEN c."dataVencimento" < ${pHoje} THEN 'vencido' ELSE 'aberto' END AS grupo
         FROM contas c
         LEFT JOIN plano_de_conta p ON p.id = c."planoDeContaId"
         WHERE ${condicoes.join(' AND ')}
           AND ((c."dataVencimento" < ${pHoje} AND c."dataVencimento" <= ${fim})
             OR c."dataVencimento" BETWEEN ${inicio} AND ${fim})
       ) x GROUP BY grupo, tipo`,
      p.valores,
    );
    const busca = (grupo: string, tipo: string) =>
      linhas.find((l) => l.grupo === grupo && l.tipo === tipo);
    const pendencia = (tipo: string) => ({
      valor: new Big(busca('aberto', tipo)?.valor ?? 0).toFixed(2),
      quantidade: Number(busca('aberto', tipo)?.quantidade ?? 0),
    });
    const vencPagar = busca('vencido', 'PAGAR');
    const vencReceber = busca('vencido', 'RECEBER');
    return {
      aReceber: pendencia('RECEBER'),
      aPagar: pendencia('PAGAR'),
      vencidos: {
        valor: new Big(vencPagar?.valor ?? 0)
          .plus(vencReceber?.valor ?? 0)
          .toFixed(2),
        quantidade:
          Number(vencPagar?.quantidade ?? 0) +
          Number(vencReceber?.quantidade ?? 0),
        pagar: new Big(vencPagar?.valor ?? 0).toFixed(2),
        receber: new Big(vencReceber?.valor ?? 0).toFixed(2),
      },
    };
  }

  private async evolucao(mes: string, f: Filtros, hoje: string) {
    const inicio = primeiroDia(mes);
    const fim = ultimoDia(mes);
    const fimRealizado = fim < hoje ? fim : hoje;
    // Contas não têm conta bancária antes da liquidação: sem projeção ao filtrar banco.
    const projetar = fim > hoje && !f.contaBancariaId;

    const p = new Parametros();
    const banco = f.contaBancariaId ? p.add(f.contaBancariaId) : null;
    const delta = banco
      ? `(CASE WHEN m."contaDestinoId" = ${banco} THEN m.valor ELSE 0 END) - (CASE WHEN m."contaOrigemId" = ${banco} THEN m.valor ELSE 0 END)`
      : `(CASE WHEN m."contaDestinoId" IS NOT NULL THEN m.valor ELSE 0 END) - (CASE WHEN m."contaOrigemId" IS NOT NULL THEN m.valor ELSE 0 END)`;
    const realizadoQuery =
      inicio <= hoje
        ? this.db.query<{ dia: string; valor: string }[]>(
            `SELECT m.data::text AS dia, SUM(${delta})::text AS valor
             FROM movimentacoes m
             WHERE m.data BETWEEN ${p.add(inicio)} AND ${p.add(fimRealizado)}
             GROUP BY m.data`,
            p.valores,
          )
        : Promise.resolve([]);

    const pp = new Parametros();
    const projecaoQuery = projetar
      ? this.db.query<{ dia: string; valor: string }[]>(
          `SELECT c."dataVencimento"::text AS dia,
             SUM(CASE WHEN c.tipo = 'RECEBER' THEN c."valorOriginal" ELSE -c."valorOriginal" END)::text AS valor
           FROM contas c
           WHERE c.situacao = 'ABERTA'
             AND c."dataVencimento" > ${pp.add(hoje)} AND c."dataVencimento" <= ${pp.add(fim)}
           GROUP BY c."dataVencimento"`,
          pp.valores,
        )
      : Promise.resolve([]);

    const [saldoAntes, realizado, saldoHoje, projecao] = await Promise.all([
      inicio <= hoje
        ? this.saldoEm(diaAnterior(inicio), f)
        : Promise.resolve(new Big(0)),
      realizadoQuery,
      projetar ? this.saldoEm(hoje, f) : Promise.resolve(new Big(0)),
      projecaoQuery,
    ]);

    return {
      projetado: projetar,
      pontos: montarEvolucao({
        inicio,
        fim,
        hoje,
        saldoAntesDoInicio: saldoAntes,
        realizadoPorDia: new Map(realizado.map((r) => [r.dia, r.valor])),
        saldoHoje,
        projetar,
        projetadoPorDia: new Map(projecao.map((r) => [r.dia, r.valor])),
      }),
    };
  }

  private async saldosPorConta(mes: string, f: Filtros, hoje: string) {
    const p = new Parametros();
    const data = p.add(this.dataSaldo(mes, hoje));
    const filtroBanco = f.contaBancariaId
      ? `WHERE b.id = ${p.add(f.contaBancariaId)}`
      : '';
    const linhas = await this.db.query<
      {
        contaBancariaId: number;
        nome: string;
        isActive: boolean;
        saldo: string;
      }[]
    >(
      `SELECT b.id AS "contaBancariaId", b.nome, b."isActive",
         COALESCE(SUM(CASE WHEN m."contaDestinoId" = b.id THEN m.valor ELSE 0 END)
           - SUM(CASE WHEN m."contaOrigemId" = b.id THEN m.valor ELSE 0 END), 0)::text AS saldo
       FROM conta_bancaria b
       LEFT JOIN movimentacoes m
         ON (m."contaDestinoId" = b.id OR m."contaOrigemId" = b.id) AND m.data <= ${data}
       ${filtroBanco}
       GROUP BY b.id, b.nome, b."isActive"`,
      p.valores,
    );
    return linhas
      .map((l) => ({ ...l, saldo: new Big(l.saldo).toFixed(2) }))
      .filter((l) => l.isActive || !new Big(l.saldo).eq(0))
      .sort((a, b) => new Big(b.saldo).cmp(a.saldo))
      .map(({ contaBancariaId, nome, saldo }) => ({
        contaBancariaId,
        nome,
        saldo,
      }));
  }

  private async despesasPorCategoria(mes: string, f: Filtros) {
    const p = new Parametros();
    const condicoes = [
      `m.data BETWEEN ${p.add(primeiroDia(mes))} AND ${p.add(ultimoDia(mes))}`,
      OPERACIONAL,
      ...this.filtroClassificacao(f, p),
    ];
    if (f.contaBancariaId) {
      const banco = p.add(f.contaBancariaId);
      condicoes.push(
        `(m."contaOrigemId" = ${banco} OR m."contaDestinoId" = ${banco})`,
      );
    }
    const linhas = await this.db.query<
      {
        planoDeContaId: number | null;
        codigo: string | null;
        nome: string | null;
        valor: string;
      }[]
    >(
      `SELECT p.id AS "planoDeContaId", p.codigo, p.nome, SUM(${DESPESA})::text AS valor
       ${MOVIMENTOS_CLASSIFICADOS}
       WHERE ${condicoes.join(' AND ')}
       GROUP BY p.id, p.codigo, p.nome`,
      p.valores,
    );
    return agruparCategorias(
      linhas.map((l) => ({ ...l, nome: l.nome ?? 'Sem classificação' })),
    );
  }

  private async proximosVencimentos(f: Filtros, hoje: string) {
    const p = new Parametros();
    const condicoes = [
      `c.situacao = 'ABERTA'`,
      `c."dataVencimento" >= ${p.add(hoje)}`,
      ...this.filtroClassificacao(f, p, 'c'),
    ];
    const linhas = await this.db.query<VisaoGeral['proximosVencimentos']>(
      `SELECT c.id, c.tipo, c.descricao, cl."razaoSocial" AS "clienteNome",
         c."dataVencimento"::text AS "dataVencimento", c."valorOriginal"::text AS valor
       FROM contas c
       JOIN cliente cl ON cl.id = c."clienteId"
       LEFT JOIN plano_de_conta p ON p.id = c."planoDeContaId"
       WHERE ${condicoes.join(' AND ')}
       ORDER BY c."dataVencimento", c.id
       LIMIT 7`,
      p.valores,
    );
    return linhas;
  }
}
