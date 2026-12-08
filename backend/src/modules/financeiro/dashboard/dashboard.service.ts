import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import Big from 'big.js';
import dayjs from 'dayjs';
import { Movimento } from '@/modules/financeiro/operacoes/entities/movimento.entity';
import { Conta } from '@/modules/financeiro/operacoes/entities/conta.entity';
import {
  OrigemMovimento,
  SituacaoConta,
  TipoConta,
  TipoMovimento,
} from '@/modules/financeiro/operacoes/financeiro.enums';
import { hoje } from '@/modules/financeiro/operacoes/financeiro.utils';

export interface EvolucaoSaldoMensal {
  mes: string;
  saldoInicial: number;
  evolucao: {
    semana: number;
    dataInicial: string;
    dataFinal: string;
    saldo: number;
  }[];
}

export interface DashboardMensal {
  receita: number;
  despesas: number;
  saldo: number;
}

export interface ContasPorStatus {
  total: number;
  pendentes: number;
  quitadas: number;
  vencidas: number;
  canceladas: number;
}

export interface ContasStatusMensal {
  mes: string;
  dataReferencia: string;
  pagar: ContasPorStatus;
  receber: ContasPorStatus;
}

@Injectable()
export class DashboardService {
  constructor(private readonly db: DataSource) {}

  private ultimoDia(mes: string): number {
    const [ano, numeroMes] = mes.split('-').map(Number);
    return dayjs('2000-01-01')
      .year(ano)
      .month(numeroMes - 1)
      .daysInMonth();
  }

  async evolucaoSaldo(mes: string): Promise<EvolucaoSaldoMensal> {
    const inicio = `${mes}-01`;
    const fimMes = `${mes}-${this.ultimoDia(mes)}`;
    const dataHoje = hoje();
    const fim = fimMes < dataHoje ? fimMes : dataHoje;
    const semana =
      'CASE WHEN m.data < :inicio THEN 0 ELSE ((EXTRACT(DAY FROM m.data)::int - 1) / 7) + 1 END';
    const valores = await this.db
      .getRepository(Movimento)
      .createQueryBuilder('m')
      .select(semana, 'semana')
      .addSelect(
        'SUM((CASE WHEN m.contaDestinoId IS NOT NULL THEN m.valor ELSE 0 END) - (CASE WHEN m.contaOrigemId IS NOT NULL THEN m.valor ELSE 0 END))::text',
        'valor',
      )
      .where('m.data <= :fim', { fim })
      .setParameters({ inicio })
      .groupBy(semana)
      .getRawMany<{ semana: number; valor: string }>();

    const porSemana = new Map(valores.map((v) => [Number(v.semana), v.valor]));
    let saldo = new Big(porSemana.get(0) ?? 0);
    const resultado: EvolucaoSaldoMensal = {
      mes,
      saldoInicial: saldo.toNumber(),
      evolucao: [],
    };
    if (inicio > dataHoje) return resultado;

    const ultimoDia = Number(fim.slice(-2));
    for (let dia = 1, semana = 1; dia <= ultimoDia; dia += 7, semana++) {
      saldo = saldo.plus(porSemana.get(semana) ?? 0);
      resultado.evolucao.push({
        semana,
        dataInicial: `${mes}-${String(dia).padStart(2, '0')}`,
        dataFinal: `${mes}-${String(Math.min(dia + 6, ultimoDia)).padStart(2, '0')}`,
        saldo: saldo.toNumber(),
      });
    }
    return resultado;
  }

  async contasStatus(mes: string): Promise<ContasStatusMensal> {
    const dataReferencia = hoje();
    // Categorias exclusivas: vencidas são apenas as abertas anteriores a hoje.
    const categoria = `CASE
      WHEN c.situacao = :liquidada THEN 'quitadas'
      WHEN c.situacao = :cancelada THEN 'canceladas'
      WHEN c.dataVencimento < :hoje THEN 'vencidas'
      ELSE 'pendentes' END`;
    const linhas = await this.db
      .getRepository(Conta)
      .createQueryBuilder('c')
      .select('c.tipo', 'tipo')
      .addSelect(categoria, 'categoria')
      .addSelect('COUNT(*)::int', 'quantidade')
      .where('c.dataVencimento >= :inicio AND c.dataVencimento <= :fim', {
        inicio: `${mes}-01`,
        fim: `${mes}-${this.ultimoDia(mes)}`,
      })
      .setParameters({
        liquidada: SituacaoConta.LIQUIDADA,
        cancelada: SituacaoConta.CANCELADA,
        hoje: dataReferencia,
      })
      .groupBy('c.tipo')
      .addGroupBy(categoria)
      .getRawMany<{
        tipo: TipoConta;
        categoria: Exclude<keyof ContasPorStatus, 'total'>;
        quantidade: number;
      }>();
    const vazio = (): ContasPorStatus => ({
      total: 0,
      pendentes: 0,
      quitadas: 0,
      vencidas: 0,
      canceladas: 0,
    });
    const resultado = { mes, dataReferencia, pagar: vazio(), receber: vazio() };
    for (const linha of linhas) {
      const grupo =
        linha.tipo === TipoConta.PAGAR ? resultado.pagar : resultado.receber;
      grupo[linha.categoria] = Number(linha.quantidade);
      grupo.total += Number(linha.quantidade);
    }
    return resultado;
  }

  async cardsDashboards(mes: string): Promise<DashboardMensal> {
    // Receita e despesa consideram apenas lançamentos operacionais (avulsos e
    // liquidações). Saldo inicial e transferências ficam de fora; estornos
    // abatem o valor do lançamento original no mês em que ocorrem.
    const totais = await this.db
      .getRepository(Movimento)
      .createQueryBuilder('m')
      .leftJoin('m.estornoDe', 'o')
      .select(
        `COALESCE(SUM(CASE
          WHEN m.tipo = :entrada AND m.origem <> :estorno THEN m.valor
          WHEN m.tipo = :saida AND m.origem = :estorno THEN -m.valor
          ELSE 0 END), 0)::text`,
        'receita',
      )
      .addSelect(
        `COALESCE(SUM(CASE
          WHEN m.tipo = :saida AND m.origem <> :estorno THEN m.valor
          WHEN m.tipo = :entrada AND m.origem = :estorno THEN -m.valor
          ELSE 0 END), 0)::text`,
        'despesas',
      )
      .where('m.data >= :inicio AND m.data <= :fim', {
        inicio: `${mes}-01`,
        fim: `${mes}-${this.ultimoDia(mes)}`,
      })
      .andWhere(
        '(m.origem IN (:...operacionais) OR (m.origem = :estorno AND o.origem IN (:...operacionais)))',
      )
      .setParameters({
        entrada: TipoMovimento.ENTRADA,
        saida: TipoMovimento.SAIDA,
        estorno: OrigemMovimento.ESTORNO,
        operacionais: [OrigemMovimento.AVULSA, OrigemMovimento.LIQUIDACAO],
      })
      .getRawOne<{ receita: string; despesas: string }>();

    const receita = new Big(totais?.receita ?? 0);
    const despesas = new Big(totais?.despesas ?? 0);
    return {
      receita: receita.toNumber(),
      despesas: despesas.toNumber(),
      saldo: receita.minus(despesas).toNumber(),
    };
  }
}
