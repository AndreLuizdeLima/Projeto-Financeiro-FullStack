import { describe, expect, it } from '@jest/globals';
import { montarDre, type ValorPlanoMes } from './resultado.calculos';

const planos = [
  { id: 3, codigo: '3', nome: 'Receitas' },
  { id: 4, codigo: '4', nome: 'Despesas' },
  { id: 31, codigo: '3.1', nome: 'Vendas' },
  { id: 32, codigo: '3.2', nome: 'Serviços' },
  { id: 41, codigo: '4.1', nome: 'Administrativas' },
  { id: 411, codigo: '4.1.1', nome: 'Aluguel' },
  { id: 410, codigo: '4.1.10', nome: 'Energia' },
  { id: 42, codigo: '4.2', nome: 'Pessoal' },
];
const v = (
  codigo: string | null,
  mes: string,
  entradas: string,
  saidas: string,
  encargosEntradas = '0',
  encargosSaidas = '0',
): ValorPlanoMes => ({
  codigo,
  mes,
  entradas,
  saidas,
  encargosEntradas,
  encargosSaidas,
});
const meses = ['2026-11', '2026-12'];
const porChave = (linhas: ReturnType<typeof montarDre>) =>
  Object.fromEntries(linhas.map((l) => [l.chave, l]));

describe('Resultado — DRE gerencial', () => {
  it('soma a árvore, separa juros e multas e calcula os resultados', () => {
    const linhas = porChave(
      montarDre({
        meses,
        mesComparacao: null,
        planos,
        valores: [
          v('3.1', '2026-12', '1000', '100'), // devolução abate a receita
          v('3.2', '2026-11', '500', '0', '20'), // 20 de juros recebidos
          v('4.1.1', '2026-12', '0', '300'),
          v('4.1.10', '2026-12', '0', '110', '0', '10'), // 10 de multa paga
          v(null, '2026-12', '50', '30'),
          v('1.1', '2026-12', '200', '0'),
        ],
      }),
    );
    expect(linhas['grupo-3'].valores).toEqual(['480.00', '950.00']);
    expect(linhas['plano-31'].valores).toEqual(['0.00', '900.00']);
    expect(linhas['plano-32'].total).toBe('480.00');
    expect(linhas['grupo-4'].valores).toEqual(['0.00', '430.00']);
    expect(linhas['plano-41'].valores).toEqual(['0.00', '400.00']);
    expect(linhas['plano-410'].valores).toEqual(['0.00', '100.00']);
    expect(linhas['sem-classificacao-3'].valores).toEqual(['0.00', '50.00']);
    expect(linhas['sem-classificacao-4'].valores).toEqual(['0.00', '30.00']);
    expect(linhas['resultado-operacional'].valores).toEqual([
      '480.00',
      '520.00',
    ]);
    expect(linhas['juros-recebidos'].total).toBe('20.00');
    expect(linhas['juros-pagos'].total).toBe('10.00');
    expect(linhas['resultado-financeiro'].valores).toEqual(['20.00', '-10.00']);
    expect(linhas['resultado-liquido'].valores).toEqual(['500.00', '510.00']);
    expect(linhas['resultado-liquido'].total).toBe('1010.00');
    expect(linhas['ativo-passivo-entradas'].total).toBe('200.00');
    expect(linhas['ativo-passivo-saidas']).toBeUndefined();
    expect(linhas['plano-42']).toBeUndefined();
  });

  it('ordena os códigos numericamente e define o nível pela profundidade', () => {
    const linhas = montarDre({
      meses,
      mesComparacao: null,
      planos,
      valores: [
        v('4.1.10', '2026-12', '0', '5'),
        v('4.1.1', '2026-12', '0', '5'),
      ],
    });
    expect(
      linhas.filter((l) => l.tipo === 'conta' && l.codigo?.startsWith('4')),
    ).toMatchObject([
      { codigo: '4.1', nivel: 1 },
      { codigo: '4.1.1', nivel: 2 },
      { codigo: '4.1.10', nivel: 2 },
    ]);
  });

  it('preenche a comparação também quando o mês está na janela', () => {
    const linhas = porChave(
      montarDre({
        meses,
        mesComparacao: '2026-11',
        planos,
        valores: [
          v('3.1', '2026-11', '300', '0'),
          v('3.1', '2025-12', '1', '0'),
        ],
      }),
    );
    expect(linhas['plano-31'].valores).toEqual(['300.00', '0.00']);
    expect(linhas['plano-31'].comparacao).toBe('300.00');
    expect(linhas['plano-31'].total).toBe('300.00');
  });

  it('sem comparação deixa o campo nulo', () => {
    const [primeira] = montarDre({
      meses,
      mesComparacao: null,
      planos,
      valores: [],
    });
    expect(primeira).toMatchObject({ chave: 'grupo-3', comparacao: null });
  });
});
