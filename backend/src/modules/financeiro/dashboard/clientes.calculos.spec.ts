import { describe, expect, it } from '@jest/globals';
import { montarRanking, type ValorContraparte } from './clientes.calculos';

const v = (
  clienteId: number | null,
  valor: string,
  quantidade = 1,
): ValorContraparte => ({
  clienteId,
  nome: clienteId === null ? null : `Cliente ${clienteId}`,
  valor,
  quantidade,
});

describe('Clientes e fornecedores: ranking', () => {
  it('ordena pelo valor, limita o top e soma os demais', () => {
    const r = montarRanking(
      [v(1, '100'), v(2, '300'), v(3, '200'), v(4, '50'), v(null, '350')],
      [],
      2,
    );
    expect(r.itens.map((i) => i.clienteId)).toEqual([2, 3]);
    expect(r.total).toBe('1000.00');
    expect(r.semContraparte).toBe('350.00');
    expect(r.contrapartes).toBe(4);
    expect(r.demais).toEqual({ valor: '150.00', contrapartes: 2 });
    expect(r.itens[0].participacao).toBe(30);
    // As 5 maiores (aqui, todas as 4) somam 650 de 1000.
    expect(r.concentracaoTop5).toBe(65);
  });

  it('compara com o período anterior e deixa a variação nula sem base', () => {
    const r = montarRanking(
      [v(1, '150'), v(2, '80')],
      [v(1, '100'), v(3, '999')],
      10,
    );
    expect(r.itens[0]).toMatchObject({
      clienteId: 1,
      valorAnterior: '100.00',
      variacao: 50,
    });
    expect(r.itens[1]).toMatchObject({
      clienteId: 2,
      valorAnterior: '0.00',
      variacao: null,
    });
  });

  it('ignora contrapartes zeradas e não divide por zero', () => {
    const r = montarRanking([v(1, '0')], [], 10);
    expect(r.itens).toEqual([]);
    expect(r.contrapartes).toBe(0);
    expect(r.concentracaoTop5).toBeNull();
  });
});
