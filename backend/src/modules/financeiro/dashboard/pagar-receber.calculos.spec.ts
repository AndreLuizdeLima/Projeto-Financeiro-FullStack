import { describe, expect, it } from '@jest/globals';
import {
  dataReferencia,
  encargosEstimados,
  faixaAtraso,
  montarAging,
  montarInadimplencia,
} from './pagar-receber.calculos';

describe('Pagar e receber: cálculos', () => {
  it('classifica os dias de atraso nas faixas, com os limites inclusivos', () => {
    expect(faixaAtraso(-10)).toBe('a-vencer');
    expect(faixaAtraso(0)).toBe('a-vencer');
    expect(faixaAtraso(1)).toBe('1-30');
    expect(faixaAtraso(30)).toBe('1-30');
    expect(faixaAtraso(31)).toBe('31-60');
    expect(faixaAtraso(60)).toBe('31-60');
    expect(faixaAtraso(61)).toBe('61-90');
    expect(faixaAtraso(90)).toBe('61-90');
    expect(faixaAtraso(91)).toBe('90+');
    expect(faixaAtraso(400)).toBe('90+');
  });

  it('usa o fim do mês como referência só para meses já encerrados', () => {
    expect(dataReferencia('2026-10', '2026-12-05')).toBe('2026-10-31');
    expect(dataReferencia('2026-12', '2026-12-05')).toBe('2026-12-05');
    expect(dataReferencia('2027-02', '2026-12-05')).toBe('2026-12-05');
  });

  it('monta todas as faixas e soma os valores de cada tipo', () => {
    const aging = montarAging([
      { tipo: 'RECEBER', faixa: '1-30', valor: '100.10', quantidade: 2 },
      { tipo: 'RECEBER', faixa: '1-30', valor: '50', quantidade: 1 },
      { tipo: 'PAGAR', faixa: '90+', valor: '30', quantidade: 1 },
    ]);
    expect(aging.map((l) => l.chave)).toEqual([
      'a-vencer',
      '1-30',
      '31-60',
      '61-90',
      '90+',
    ]);
    expect(aging[1].receber).toEqual({ valor: '150.10', quantidade: 3 });
    expect(aging[1].pagar).toEqual({ valor: '0.00', quantidade: 0 });
    expect(aging[4].pagar).toEqual({ valor: '30.00', quantidade: 1 });
  });

  it('calcula o percentual de inadimplência e deixa nulo sem contas em aberto', () => {
    const serie = montarInadimplencia(
      [
        { mes: '2026-11', data: '2026-11-30' },
        { mes: '2026-12', data: '2026-12-05' },
      ],
      [{ data: '2026-12-05', emAberto: '400', vencido: '100' }],
    );
    expect(serie).toEqual([
      {
        mes: '2026-11',
        dataReferencia: '2026-11-30',
        emAberto: '0.00',
        vencido: '0.00',
        percentual: null,
      },
      {
        mes: '2026-12',
        dataReferencia: '2026-12-05',
        emAberto: '400.00',
        vencido: '100.00',
        percentual: 25,
      },
    ]);
  });

  it('estima juros e multa com a mesma regra da liquidação', () => {
    // 1000 × 0,1% × 10 dias = 10 de juros; 2% de multa = 20.
    expect(
      encargosEstimados({
        valor: '1000',
        dataVencimento: '2026-11-25',
        taxaJurosDiaria: '0.1',
        taxaMulta: '2',
        referencia: '2026-12-05',
      }),
    ).toBe('30.00');
  });
});
