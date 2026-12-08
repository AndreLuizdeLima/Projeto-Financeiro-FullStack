import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import Big from 'big.js';
import { hoje as hojeFinanceiro } from '@/modules/financeiro/operacoes/financeiro.utils';
import type { FiltrosQueryDto } from './dto/filtros-query.dto';
import {
  CONTAS_ABERTAS,
  Parametros,
  abertasEm,
  filtroClassificacao,
  type FiltrosDashboard,
} from './dashboard.sql';
import {
  dataReferencia,
  encargosEstimados,
  faixaAtraso,
  montarAging,
  montarInadimplencia,
  type LinhaAging,
  type PontoInadimplencia,
  type TipoConta,
} from './pagar-receber.calculos';
import { deslocarMes, primeiroDia, ultimoDia } from './visao-geral.calculos';

/** Meses da série de inadimplência, terminando no mês selecionado. */
export const MESES_INADIMPLENCIA = 6;
/** Janela, em dias, do indicador "vence em breve". */
export const DIAS_A_VENCER = 30;
/** Quantidade de contas na lista de vencidas. */
export const LIMITE_VENCIDAS = 10;

export interface PosicaoTipo {
  emAberto: string;
  quantidade: number;
  vencido: string;
  quantidadeVencida: number;
  aVencer30: string;
}

export interface RealizadoTipo {
  quantidade: number;
  valor: string;
  /** Média de dias entre vencimento e pagamento (negativo: pago antes). */
  prazoMedio: number | null;
  /** Percentual das contas pagas até o vencimento. */
  percentualEmDia: number | null;
  juros: string;
  multa: string;
}

export interface ContaVencida {
  id: number;
  tipo: TipoConta;
  descricao: string;
  clienteNome: string;
  dataVencimento: string;
  diasAtraso: number;
  valor: string;
  encargosEstimados: string;
}

export interface PagarReceber {
  mes: string;
  dataReferencia: string;
  /** O filtro de conta bancária só vale para o realizado: contas em aberto não têm banco. */
  filtroBancoIgnorado: boolean;
  posicao: { receber: PosicaoTipo; pagar: PosicaoTipo };
  aging: LinhaAging[];
  inadimplencia: PontoInadimplencia[];
  realizado: { receber: RealizadoTipo; pagar: RealizadoTipo };
  vencidas: ContaVencida[];
}

@Injectable()
export class PagarReceberService {
  constructor(private readonly db: DataSource) {}

  async pagarReceber(dto: FiltrosQueryDto): Promise<PagarReceber> {
    const hoje = hojeFinanceiro();
    const referencia = dataReferencia(dto.mes, hoje);
    const f: FiltrosDashboard = {
      contaBancariaId: dto.contaBancariaId,
      centroDeCustoId: dto.centroDeCustoId,
      planoDeContaId: dto.planoDeContaId,
      clienteId: dto.clienteId,
    };
    // Meses que já começaram: a inadimplência de um mês futuro não existe ainda.
    const referencias = Array.from({ length: MESES_INADIMPLENCIA }, (_, i) =>
      deslocarMes(dto.mes, i - MESES_INADIMPLENCIA + 1),
    )
      .filter((mes) => primeiroDia(mes) <= hoje)
      .map((mes) => ({ mes, data: dataReferencia(mes, hoje) }));

    const [porDias, inadimplencia, realizado, vencidas] = await Promise.all([
      this.abertasPorDias(referencia, hoje, f),
      this.inadimplencia(
        referencias.map((r) => r.data),
        hoje,
        f,
      ),
      this.realizado(dto.mes, f),
      this.vencidas(referencia, hoje, f),
    ]);

    const posicao = (tipo: TipoConta): PosicaoTipo => {
      const linhas = porDias.filter((l) => l.tipo === tipo);
      const soma = (lista: typeof linhas) =>
        lista.reduce((s, l) => s.plus(l.valor), new Big(0)).toFixed(2);
      const conta = (lista: typeof linhas) =>
        lista.reduce((s, l) => s + Number(l.quantidade), 0);
      const vencidas = linhas.filter((l) => l.dias > 0);
      return {
        emAberto: soma(linhas),
        quantidade: conta(linhas),
        vencido: soma(vencidas),
        quantidadeVencida: conta(vencidas),
        aVencer30: soma(
          linhas.filter((l) => l.dias <= 0 && l.dias >= -DIAS_A_VENCER),
        ),
      };
    };
    const realizadoDe = (tipo: TipoConta): RealizadoTipo => {
      const l = realizado.find((r) => r.tipo === tipo);
      const quantidade = Number(l?.quantidade ?? 0);
      return {
        quantidade,
        valor: new Big(l?.valor ?? 0).toFixed(2),
        prazoMedio:
          quantidade === 0 ? null : Number(Number(l!.prazoMedio).toFixed(1)),
        percentualEmDia:
          quantidade === 0
            ? null
            : Number(((Number(l!.emDia) / quantidade) * 100).toFixed(1)),
        juros: new Big(l?.juros ?? 0).toFixed(2),
        multa: new Big(l?.multa ?? 0).toFixed(2),
      };
    };

    return {
      mes: dto.mes,
      dataReferencia: referencia,
      filtroBancoIgnorado: !!f.contaBancariaId,
      posicao: { receber: posicao('RECEBER'), pagar: posicao('PAGAR') },
      aging: montarAging(
        porDias.map((l) => ({
          tipo: l.tipo,
          faixa: faixaAtraso(l.dias),
          valor: l.valor,
          quantidade: Number(l.quantidade),
        })),
      ),
      inadimplencia: montarInadimplencia(referencias, inadimplencia),
      realizado: {
        receber: realizadoDe('RECEBER'),
        pagar: realizadoDe('PAGAR'),
      },
      vencidas: vencidas.map((c) => ({
        id: c.id,
        tipo: c.tipo,
        descricao: c.descricao,
        clienteNome: c.clienteNome,
        dataVencimento: c.dataVencimento,
        diasAtraso: Number(c.diasAtraso),
        valor: new Big(c.valor).toFixed(2),
        encargosEstimados: encargosEstimados({
          valor: c.valor,
          dataVencimento: c.dataVencimento,
          taxaJurosDiaria: c.taxaJurosDiaria,
          taxaMulta: c.taxaMulta,
          referencia,
        }),
      })),
    };
  }

  /** Valor em aberto por tipo e dias de atraso (negativo: dias até vencer). */
  private abertasPorDias(
    referencia: string,
    hoje: string,
    f: FiltrosDashboard,
  ) {
    const p = new Parametros();
    const ref = `${p.add(referencia)}::date`;
    return this.db.query<
      { tipo: TipoConta; dias: number; valor: string; quantidade: string }[]
    >(
      `SELECT c.tipo, (${ref} - c."dataVencimento")::int AS dias,
         SUM(c."valorOriginal")::text AS valor, COUNT(*)::int AS quantidade
       ${CONTAS_ABERTAS}
       WHERE ${abertasEm(ref, hoje, f, p).join(' AND ')}
       GROUP BY c.tipo, 2`,
      p.valores,
    );
  }

  /** Total a receber em aberto e parte vencida no fim de cada mês. */
  private inadimplencia(datas: string[], hoje: string, f: FiltrosDashboard) {
    if (datas.length === 0) return Promise.resolve([]);
    const p = new Parametros();
    const lista = p.add(datas);
    const ref = 'r.ref';
    return this.db.query<{ data: string; emAberto: string; vencido: string }[]>(
      `SELECT r.ref::text AS data,
         SUM(c."valorOriginal")::text AS "emAberto",
         COALESCE(SUM(c."valorOriginal") FILTER (WHERE c."dataVencimento" < r.ref), 0)::text AS vencido
       FROM unnest(${lista}::date[]) AS r(ref)
       JOIN contas c ON c.tipo = 'RECEBER'
       LEFT JOIN liquidacoes la ON la."contaId" = c.id AND la."estornadaEm" IS NULL
       LEFT JOIN plano_de_conta p ON p.id = c."planoDeContaId"
       WHERE ${abertasEm(ref, hoje, f, p).join(' AND ')}
       GROUP BY r.ref`,
      p.valores,
    );
  }

  /** Liquidações ativas pagas no mês: prazo de pagamento, juros e multas. */
  private realizado(mes: string, f: FiltrosDashboard) {
    const p = new Parametros();
    const condicoes = [
      `l."estornadaEm" IS NULL`,
      `l."dataPagamento" BETWEEN ${p.add(primeiroDia(mes))} AND ${p.add(ultimoDia(mes))}`,
      ...filtroClassificacao(f, p, 'c'),
    ];
    if (f.contaBancariaId)
      condicoes.push(`l."contaBancariaId" = ${p.add(f.contaBancariaId)}`);
    return this.db.query<
      {
        tipo: TipoConta;
        quantidade: string;
        valor: string;
        prazoMedio: string;
        emDia: string;
        juros: string;
        multa: string;
      }[]
    >(
      `SELECT c.tipo, COUNT(*)::int AS quantidade,
         SUM(l."valorTotal")::text AS valor,
         AVG(l."dataPagamento" - c."dataVencimento")::text AS "prazoMedio",
         COUNT(*) FILTER (WHERE l."dataPagamento" <= c."dataVencimento")::int AS "emDia",
         SUM(l.juros)::text AS juros, SUM(l.multa)::text AS multa
       FROM liquidacoes l
       JOIN contas c ON c.id = l."contaId"
       LEFT JOIN plano_de_conta p ON p.id = c."planoDeContaId"
       WHERE ${condicoes.join(' AND ')}
       GROUP BY c.tipo`,
      p.valores,
    );
  }

  /** Maiores contas vencidas em aberto na data de referência. */
  private vencidas(referencia: string, hoje: string, f: FiltrosDashboard) {
    const p = new Parametros();
    const ref = `${p.add(referencia)}::date`;
    const condicoes = [
      ...abertasEm(ref, hoje, f, p),
      `c."dataVencimento" < ${ref}`,
    ];
    return this.db.query<
      {
        id: number;
        tipo: TipoConta;
        descricao: string;
        clienteNome: string;
        dataVencimento: string;
        diasAtraso: number;
        valor: string;
        taxaJurosDiaria: string;
        taxaMulta: string;
      }[]
    >(
      `SELECT c.id, c.tipo, c.descricao, cl."razaoSocial" AS "clienteNome",
         c."dataVencimento"::text AS "dataVencimento",
         (${ref} - c."dataVencimento")::int AS "diasAtraso",
         c."valorOriginal"::text AS valor,
         c."taxaJurosDiaria"::text AS "taxaJurosDiaria",
         c."taxaMulta"::text AS "taxaMulta"
       ${CONTAS_ABERTAS}
       JOIN cliente cl ON cl.id = c."clienteId"
       WHERE ${condicoes.join(' AND ')}
       ORDER BY c."valorOriginal" DESC, c."dataVencimento"
       LIMIT ${LIMITE_VENCIDAS}`,
      p.valores,
    );
  }
}
