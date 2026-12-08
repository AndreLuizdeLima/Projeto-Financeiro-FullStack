import { describe, expect, it } from '@jest/globals';
import {
  agruparCategorias,
  deslocarMes,
  montarEvolucao,
  ultimoDia,
} from './visao-geral.calculos';

const base = {
  inicio: '2026-12-01',
  fim: '2026-12-05',
  saldoAntesDoInicio: '100',
  realizadoPorDia: new Map<string, string>(),
  saldoHoje: '0',
  projetar: false,
  projetadoPorDia: new Map<string, string>(),
};

describe('Visão geral — cálculos', () => {
  it.each([
    ['2026-02', '2026-02-28'],
    ['2028-02', '2028-02-29'],
    ['2026-12', '2026-12-31'],
  ])('último dia de %s é %s', (mes, dia) => {
    expect(ultimoDia(mes)).toBe(dia);
  });

  it('desloca meses atravessando o ano', () => {
    expect(deslocarMes('2026-01', -1)).toBe('2025-12');
    expect(deslocarMes('2026-12', -12)).toBe('2025-12');
  });

  it('acumula o realizado dia a dia em mês passado', () => {
    const pontos = montarEvolucao({
      ...base,
      hoje: '2027-01-10',
      realizadoPorDia: new Map([
        ['2026-12-02', '50'],
        ['2026-12-04', '-30.5'],
      ]),
    });
    expect(pontos.map((p) => p.realizado)).toEqual([
      '100.00',
      '150.00',
      '150.00',
      '119.50',
      '119.50',
    ]);
    expect(pontos.every((p) => p.projetado === null)).toBe(true);
  });

  it('projeta após hoje a partir do saldo de hoje e encontra as séries em hoje', () => {
    const pontos = montarEvolucao({
      ...base,
      hoje: '2026-12-03',
      realizadoPorDia: new Map([['2026-12-03', '20']]),
      saldoHoje: '120',
      projetar: true,
      projetadoPorDia: new Map([
        ['2026-12-04', '-70'],
        ['2026-12-05', '10'],
      ]),
    });
    expect(pontos).toEqual([
      { data: '2026-12-01', realizado: '100.00', projetado: null },
      { data: '2026-12-02', realizado: '100.00', projetado: null },
      { data: '2026-12-03', realizado: '120.00', projetado: '120.00' },
      { data: '2026-12-04', realizado: null, projetado: '50.00' },
      { data: '2026-12-05', realizado: null, projetado: '60.00' },
    ]);
  });

  it('em mês futuro inclui na base as contas que vencem antes do início', () => {
    const pontos = montarEvolucao({
      ...base,
      hoje: '2026-11-20',
      saldoHoje: '1000',
      projetar: true,
      projetadoPorDia: new Map([
        ['2026-11-25', '-200'],
        ['2026-12-02', '50'],
      ]),
    });
    expect(pontos.map((p) => p.projetado)).toEqual([
      '800.00',
      '850.00',
      '850.00',
      '850.00',
      '850.00',
    ]);
    expect(pontos.every((p) => p.realizado === null)).toBe(true);
  });

  it('omite dias futuros quando não há projeção', () => {
    expect(
      montarEvolucao({ ...base, hoje: '2026-12-02' }).map((p) => p.data),
    ).toEqual(['2026-12-01', '2026-12-02']);
  });

  it('mantém as 5 maiores categorias e soma o restante em Outras', () => {
    const linhas = [10, 70, 30, 0, 50, 20, 40, 60, -5].map((v, i) => ({
      planoDeContaId: i + 1,
      codigo: `4.${i + 1}`,
      nome: `C${i + 1}`,
      valor: String(v),
    }));
    expect(agruparCategorias(linhas)).toEqual([
      { planoDeContaId: 2, codigo: '4.2', nome: 'C2', valor: '70.00' },
      { planoDeContaId: 8, codigo: '4.8', nome: 'C8', valor: '60.00' },
      { planoDeContaId: 5, codigo: '4.5', nome: 'C5', valor: '50.00' },
      { planoDeContaId: 7, codigo: '4.7', nome: 'C7', valor: '40.00' },
      { planoDeContaId: 3, codigo: '4.3', nome: 'C3', valor: '30.00' },
      { planoDeContaId: null, codigo: null, nome: 'Outras', valor: '30.00' },
    ]);
  });

  it('não cria Outras para uma única categoria excedente', () => {
    const linhas = [6, 5, 4, 3, 2, 1].map((v) => ({
      planoDeContaId: v,
      codigo: null,
      nome: `C${v}`,
      valor: String(v),
    }));
    expect(agruparCategorias(linhas)).toHaveLength(6);
    expect(agruparCategorias(linhas).at(-1)?.nome).toBe('C1');
  });
});
