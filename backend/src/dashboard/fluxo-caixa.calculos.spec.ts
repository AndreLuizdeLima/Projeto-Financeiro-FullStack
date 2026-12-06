import { describe, expect, it } from '@jest/globals';
import Big from 'big.js';
import { janelaMeses, montarFluxoMensal } from './fluxo-caixa.calculos';

const vazio = {
  realizadoPorMes: new Map(),
  previstoPorMes: new Map(),
  saldoAntesDaJanela: '0',
  variacaoSaldoPorMes: new Map<string, string>(),
  saldoHoje: '0',
  projetar: true,
  previstoSaldoPorMes: new Map<string, Big>(),
};

describe('Fluxo de caixa — cálculos', () => {
  it('monta 12 meses, de 5 antes a 6 depois da referência', () => {
    const meses = janelaMeses('2026-12');
    expect(meses).toHaveLength(12);
    expect(meses[0]).toBe('2026-07');
    expect(meses[5]).toBe('2026-12');
    expect(meses[11]).toBe('2027-06');
  });

  it('usa o realizado no passado e projeta a partir do mês atual', () => {
    const meses = montarFluxoMensal({
      ...vazio,
      meses: ['2026-10', '2026-11', '2026-12', '2027-01'],
      mesAtual: '2026-12',
      saldoAntesDaJanela: '1000',
      variacaoSaldoPorMes: new Map([
        ['2026-10', '200'],
        ['2026-11', '-50'],
        ['2026-12', '999'], // mês atual: o saldo vem de saldoHoje
      ]),
      saldoHoje: '1300',
      previstoSaldoPorMes: new Map([
        ['2026-12', new Big('-100')],
        ['2027-01', new Big('400')],
      ]),
      realizadoPorMes: new Map([
        ['2026-12', { entradas: '300', saidas: '40' }],
      ]),
      previstoPorMes: new Map([
        ['2026-12', { entradas: '500', saidas: '600' }],
      ]),
    });
    expect(meses.map((m) => [m.saldoFinal, m.saldoProjetado])).toEqual([
      ['1200.00', false],
      ['1150.00', false],
      ['1200.00', true],
      ['1600.00', true],
    ]);
    expect(meses[2]).toMatchObject({
      entradasRealizadas: '300.00',
      saidasRealizadas: '40.00',
      entradasPrevistas: '500.00',
      saidasPrevistas: '600.00',
      resultado: '160.00',
    });
  });

  it('sem projeção mostra o saldo de hoje no mês atual e nada no futuro', () => {
    const meses = montarFluxoMensal({
      ...vazio,
      meses: ['2026-12', '2027-01'],
      mesAtual: '2026-12',
      saldoHoje: '50',
      projetar: false,
    });
    expect(meses.map((m) => [m.saldoFinal, m.saldoProjetado])).toEqual([
      ['50.00', false],
      [null, false],
    ]);
  });

  it('em janela futura soma na base os previstos dos meses anteriores a ela', () => {
    const meses = montarFluxoMensal({
      ...vazio,
      meses: ['2027-03'],
      mesAtual: '2026-12',
      saldoHoje: '100',
      previstoSaldoPorMes: new Map([
        ['2026-12', new Big('10')],
        ['2027-01', new Big('20')],
        ['2027-03', new Big('5')],
      ]),
    });
    expect(meses[0].saldoFinal).toBe('135.00');
  });
});
