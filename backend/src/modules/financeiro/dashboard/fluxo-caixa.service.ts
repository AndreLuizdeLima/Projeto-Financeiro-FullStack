import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import Big from 'big.js';
import dayjs from 'dayjs';
import { hoje as hojeFinanceiro } from '@/modules/financeiro/operacoes/financeiro.utils';
import type { FiltrosQueryDto } from './dto/filtros-query.dto';
import {
  DESPESA,
  MOVIMENTOS_CLASSIFICADOS,
  OPERACIONAL,
  Parametros,
  RECEITA,
  deltaSaldo,
  filtroBanco,
  filtroClassificacao,
  saldoEm,
  type FiltrosDashboard,
} from './dashboard.sql';
import {
  janelaMeses,
  montarFluxoMensal,
  type MesFluxo,
  type TotaisMes,
} from './fluxo-caixa.calculos';
import { diaAnterior, primeiroDia, ultimoDia } from './visao-geral.calculos';

export const HORIZONTES_PROJECAO = [30, 60, 90] as const;

export interface FluxoCaixa {
  mes: string;
  dataReferencia: string;
  /** Falso com filtro de conta bancária: contas em aberto ainda não têm banco. */
  projecaoDisponivel: boolean;
  saldoHoje: string;
  projecoes: { dias: number; data: string; saldo: string }[];
  vencidos: { receber: string; pagar: string };
  meses: MesFluxo[];
}

@Injectable()
export class FluxoCaixaService {
  constructor(private readonly db: DataSource) {}

  async fluxoCaixa(dto: FiltrosQueryDto): Promise<FluxoCaixa> {
    const hoje = hojeFinanceiro();
    const mesAtual = hoje.slice(0, 7);
    const f: FiltrosDashboard = {
      contaBancariaId: dto.contaBancariaId,
      centroDeCustoId: dto.centroDeCustoId,
      planoDeContaId: dto.planoDeContaId,
      clienteId: dto.clienteId,
    };
    const meses = janelaMeses(dto.mes);
    const inicio = primeiroDia(meses[0]);
    const fim = ultimoDia(meses[meses.length - 1]);
    const projetar = !f.contaBancariaId;
    const ultimoHorizonte = dayjs(hoje)
      .add(HORIZONTES_PROJECAO[HORIZONTES_PROJECAO.length - 1], 'day')
      .format('YYYY-MM-DD');

    const [
      realizado,
      previsto,
      saldoAntes,
      variacaoSaldo,
      saldoHoje,
      previstoSaldo,
      previstoDiario,
      vencidos,
    ] = await Promise.all([
      this.realizadoPorMes(inicio, fim < hoje ? fim : hoje, f),
      projetar ? this.previstoPorMes(hoje, fim, f) : Promise.resolve([]),
      saldoEm(this.db, diaAnterior(inicio), f),
      this.variacaoSaldoPorMes(inicio, fim < hoje ? fim : hoje, f),
      saldoEm(this.db, hoje, f),
      // O saldo é da empresa inteira: a projeção ignora os filtros de classificação.
      projetar ? this.previstoPorMes(hoje, fim, {}) : Promise.resolve([]),
      projetar
        ? this.previstoPorDia(hoje, ultimoHorizonte)
        : Promise.resolve([]),
      this.vencidos(hoje, f),
    ]);

    const totais = (
      linhas: { mes: string; entradas: string; saidas: string }[],
    ) =>
      new Map<string, TotaisMes>(
        linhas.map((l) => [l.mes, { entradas: l.entradas, saidas: l.saidas }]),
      );

    const projecoes = HORIZONTES_PROJECAO.map((dias) => {
      const data = dayjs(hoje).add(dias, 'day').format('YYYY-MM-DD');
      const saldo = previstoDiario
        .filter((l) => l.dia <= data)
        .reduce((soma, l) => soma.plus(l.valor), new Big(saldoHoje));
      return { dias, data, saldo: saldo.toFixed(2) };
    });

    return {
      mes: dto.mes,
      dataReferencia: hoje,
      projecaoDisponivel: projetar,
      saldoHoje: saldoHoje.toFixed(2),
      projecoes: projetar ? projecoes : [],
      vencidos,
      meses: montarFluxoMensal({
        meses,
        mesAtual,
        realizadoPorMes: totais(realizado),
        previstoPorMes: totais(previsto),
        saldoAntesDaJanela: saldoAntes,
        variacaoSaldoPorMes: new Map(
          variacaoSaldo.map((l) => [l.mes, l.valor]),
        ),
        saldoHoje,
        projetar,
        previstoSaldoPorMes: new Map(
          previstoSaldo.map((l) => [
            l.mes,
            new Big(l.entradas).minus(l.saidas),
          ]),
        ),
      }),
    };
  }

  /** Entradas e saídas operacionais realizadas, com as mesmas regras da Visão geral. */
  private realizadoPorMes(inicio: string, fim: string, f: FiltrosDashboard) {
    if (fim < inicio) return Promise.resolve([]);
    const p = new Parametros();
    const condicoes = [
      `m.data BETWEEN ${p.add(inicio)} AND ${p.add(fim)}`,
      OPERACIONAL,
      ...filtroClassificacao(f, p),
      ...filtroBanco(f, p),
    ];
    return this.db.query<{ mes: string; entradas: string; saidas: string }[]>(
      `SELECT to_char(m.data, 'YYYY-MM') AS mes,
         SUM(${RECEITA})::text AS entradas, SUM(${DESPESA})::text AS saidas
       ${MOVIMENTOS_CLASSIFICADOS}
       WHERE ${condicoes.join(' AND ')}
       GROUP BY 1`,
      p.valores,
    );
  }

  /** Contas em aberto que vencem de hoje em diante, por mês de vencimento. */
  private previstoPorMes(hoje: string, fim: string, f: FiltrosDashboard) {
    const p = new Parametros();
    const condicoes = [
      `c.situacao = 'ABERTA'`,
      `c."dataVencimento" BETWEEN ${p.add(hoje)} AND ${p.add(fim)}`,
      ...filtroClassificacao(f, p, 'c'),
    ];
    return this.db.query<{ mes: string; entradas: string; saidas: string }[]>(
      `SELECT to_char(c."dataVencimento", 'YYYY-MM') AS mes,
         SUM(CASE WHEN c.tipo = 'RECEBER' THEN c."valorOriginal" ELSE 0 END)::text AS entradas,
         SUM(CASE WHEN c.tipo = 'PAGAR' THEN c."valorOriginal" ELSE 0 END)::text AS saidas
       FROM contas c
       LEFT JOIN plano_de_conta p ON p.id = c."planoDeContaId"
       WHERE ${condicoes.join(' AND ')}
       GROUP BY 1`,
      p.valores,
    );
  }

  private previstoPorDia(hoje: string, fim: string) {
    const p = new Parametros();
    return this.db.query<{ dia: string; valor: string }[]>(
      `SELECT c."dataVencimento"::text AS dia,
         SUM(CASE WHEN c.tipo = 'RECEBER' THEN c."valorOriginal" ELSE -c."valorOriginal" END)::text AS valor
       FROM contas c
       WHERE c.situacao = 'ABERTA'
         AND c."dataVencimento" BETWEEN ${p.add(hoje)} AND ${p.add(fim)}
       GROUP BY c."dataVencimento"`,
      p.valores,
    );
  }

  /** Variação de saldo de todas as movimentações (ou da conta filtrada) por mês. */
  private variacaoSaldoPorMes(
    inicio: string,
    fim: string,
    f: FiltrosDashboard,
  ) {
    if (fim < inicio) return Promise.resolve([]);
    const p = new Parametros();
    const delta = deltaSaldo(f, p);
    return this.db.query<{ mes: string; valor: string }[]>(
      `SELECT to_char(m.data, 'YYYY-MM') AS mes, SUM(${delta})::text AS valor
       FROM movimentacoes m
       WHERE m.data BETWEEN ${p.add(inicio)} AND ${p.add(fim)}
       GROUP BY 1`,
      p.valores,
    );
  }

  /** Contas abertas já vencidas: ficam fora da projeção por não terem data provável. */
  private async vencidos(hoje: string, f: FiltrosDashboard) {
    const p = new Parametros();
    const condicoes = [
      `c.situacao = 'ABERTA'`,
      `c."dataVencimento" < ${p.add(hoje)}`,
      ...filtroClassificacao(f, p, 'c'),
    ];
    const [linha] = await this.db.query<{ receber: string; pagar: string }[]>(
      `SELECT
         COALESCE(SUM(CASE WHEN c.tipo = 'RECEBER' THEN c."valorOriginal" ELSE 0 END), 0)::text AS receber,
         COALESCE(SUM(CASE WHEN c.tipo = 'PAGAR' THEN c."valorOriginal" ELSE 0 END), 0)::text AS pagar
       FROM contas c
       LEFT JOIN plano_de_conta p ON p.id = c."planoDeContaId"
       WHERE ${condicoes.join(' AND ')}`,
      p.valores,
    );
    return {
      receber: new Big(linha?.receber ?? 0).toFixed(2),
      pagar: new Big(linha?.pagar ?? 0).toFixed(2),
    };
  }
}
