import Big from 'big.js';
import { calcularLiquidacao } from '@/modules/financeiro/operacoes/financeiro.utils';
import { ultimoDia } from './visao-geral.calculos';

export type TipoConta = 'PAGAR' | 'RECEBER';

/** Faixas de atraso em dias (a vencer e quatro faixas de vencidos). */
export const FAIXAS_ATRASO = [
  { chave: 'a-vencer', rotulo: 'A vencer', min: null, max: 0 },
  { chave: '1-30', rotulo: '1 a 30 dias', min: 1, max: 30 },
  { chave: '31-60', rotulo: '31 a 60 dias', min: 31, max: 60 },
  { chave: '61-90', rotulo: '61 a 90 dias', min: 61, max: 90 },
  { chave: '90+', rotulo: 'Mais de 90 dias', min: 91, max: null },
] as const;
export type ChaveFaixa = (typeof FAIXAS_ATRASO)[number]['chave'];

/** Faixa de uma conta pelo número de dias em atraso (zero ou negativo: a vencer). */
export function faixaAtraso(dias: number): ChaveFaixa {
  const faixa = FAIXAS_ATRASO.find(
    (f) =>
      (f.min === null || dias >= f.min) && (f.max === null || dias <= f.max),
  );
  return faixa!.chave;
}

/**
 * Data de referência da posição em aberto: o último dia do mês selecionado,
 * ou hoje quando o mês ainda não terminou.
 */
export const dataReferencia = (mes: string, hoje: string) => {
  const fim = ultimoDia(mes);
  return fim < hoje ? fim : hoje;
};

export interface ValorFaixa {
  tipo: TipoConta;
  faixa: ChaveFaixa;
  valor: string;
  quantidade: number;
}

export interface LinhaAging {
  chave: ChaveFaixa;
  rotulo: string;
  receber: { valor: string; quantidade: number };
  pagar: { valor: string; quantidade: number };
}

/** Preenche todas as faixas, mesmo as sem contas, na ordem de FAIXAS_ATRASO. */
export function montarAging(valores: ValorFaixa[]): LinhaAging[] {
  return FAIXAS_ATRASO.map((f) => {
    const de = (tipo: TipoConta) => {
      const linha = valores.filter(
        (v) => v.tipo === tipo && v.faixa === f.chave,
      );
      return {
        valor: linha
          .reduce((soma, v) => soma.plus(v.valor), new Big(0))
          .toFixed(2),
        quantidade: linha.reduce((soma, v) => soma + Number(v.quantidade), 0),
      };
    };
    return {
      chave: f.chave,
      rotulo: f.rotulo,
      receber: de('RECEBER'),
      pagar: de('PAGAR'),
    };
  });
}

export interface PontoInadimplencia {
  mes: string;
  dataReferencia: string;
  emAberto: string;
  vencido: string;
  /** Vencido sobre o total a receber em aberto; nulo sem contas em aberto. */
  percentual: number | null;
}

/** Série mensal de inadimplência, com zero nos meses sem contas em aberto. */
export function montarInadimplencia(
  referencias: { mes: string; data: string }[],
  linhas: { data: string; emAberto: string; vencido: string }[],
): PontoInadimplencia[] {
  return referencias.map(({ mes, data }) => {
    const linha = linhas.find((l) => l.data === data);
    const emAberto = new Big(linha?.emAberto ?? 0);
    const vencido = new Big(linha?.vencido ?? 0);
    return {
      mes,
      dataReferencia: data,
      emAberto: emAberto.toFixed(2),
      vencido: vencido.toFixed(2),
      percentual: emAberto.eq(0)
        ? null
        : Number(vencido.div(emAberto).times(100).toFixed(2)),
    };
  });
}

/** Juros e multa que a conta teria se fosse liquidada na data de referência. */
export function encargosEstimados(c: {
  valor: string;
  dataVencimento: string;
  taxaJurosDiaria: string;
  taxaMulta: string;
  referencia: string;
}) {
  const { juros, multa } = calcularLiquidacao(
    c.valor,
    c.dataVencimento,
    c.referencia,
    c.taxaJurosDiaria,
    c.taxaMulta,
  );
  return new Big(juros).plus(multa).toFixed(2);
}
