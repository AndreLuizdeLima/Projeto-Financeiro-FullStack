import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import type { DataSource } from 'typeorm';
import '../financeiro/testing/financeiro-test.helper';
const { DashboardService } =
  (await import('./dashboard.service')) as typeof import('./dashboard.service');

describe('Dashboard — contas por status', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-01T12:00:00-03:00'));
  });
  afterEach(() => jest.useRealTimers());

  const setup = (linhas: object[] = []) => {
    const query = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      setParameters: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn<() => Promise<object[]>>().mockResolvedValue(linhas),
    };
    const db = { getRepository: () => ({ createQueryBuilder: () => query }) };
    return {
      query,
      service: new DashboardService(db as unknown as DataSource),
    };
  };

  it('mantém todas as categorias zeradas quando não há contas', async () => {
    const { service } = setup();
    const resultado = await service.contasStatus('2026-12');
    expect(resultado).toEqual({
      mes: '2026-12',
      dataReferencia: '2026-12-01',
      pagar: {
        total: 0,
        pendentes: 0,
        quitadas: 0,
        vencidas: 0,
        canceladas: 0,
      },
      receber: {
        total: 0,
        pendentes: 0,
        quitadas: 0,
        vencidas: 0,
        canceladas: 0,
      },
    });
  });

  it('separa pagar e receber e inclui canceladas no total', async () => {
    const { service } = setup([
      { tipo: 'PAGAR', categoria: 'pendentes', quantidade: 10 },
      { tipo: 'PAGAR', categoria: 'quitadas', quantidade: 5 },
      { tipo: 'PAGAR', categoria: 'vencidas', quantidade: 3 },
      { tipo: 'PAGAR', categoria: 'canceladas', quantidade: 2 },
      { tipo: 'RECEBER', categoria: 'quitadas', quantidade: 4 },
    ]);
    const resultado = await service.contasStatus('2026-12');
    expect(resultado.pagar).toEqual({
      total: 20,
      pendentes: 10,
      quitadas: 5,
      vencidas: 3,
      canceladas: 2,
    });
    expect(resultado.receber).toEqual({
      total: 4,
      pendentes: 0,
      quitadas: 4,
      vencidas: 0,
      canceladas: 0,
    });
  });

  it.each([
    ['2026-12', '31'],
    ['2026-02', '28'],
    ['2028-02', '29'],
  ])(
    'filtra %s pelo vencimento, respeitando o último dia %s',
    async (mes, dia) => {
      const { service, query } = setup();
      await service.contasStatus(mes);
      expect(query.where).toHaveBeenCalledWith(
        'c.dataVencimento >= :inicio AND c.dataVencimento <= :fim',
        { inicio: `${mes}-01`, fim: `${mes}-${dia}` },
      );
      expect(query.setParameters).toHaveBeenCalledWith({
        liquidada: 'LIQUIDADA',
        cancelada: 'CANCELADA',
        hoje: '2026-12-01',
      });
    },
  );
});

describe('Dashboard — cards de receita e despesa', () => {
  const setup = (totais: object | undefined) => {
    const query = {
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      setParameters: jest.fn().mockReturnThis(),
      getRawOne: jest
        .fn<() => Promise<object | undefined>>()
        .mockResolvedValue(totais),
    };
    const db = { getRepository: () => ({ createQueryBuilder: () => query }) };
    return {
      query,
      service: new DashboardService(db as unknown as DataSource),
    };
  };

  it('calcula o saldo a partir de receita e despesa já líquidas de estornos', async () => {
    const { service } = setup({ receita: '1500.50', despesas: '400.25' });
    expect(await service.cardsDashboards('2026-12')).toEqual({
      receita: 1500.5,
      despesas: 400.25,
      saldo: 1100.25,
    });
  });

  it('considera apenas lançamentos avulsos, liquidações e seus estornos', async () => {
    const { service, query } = setup(undefined);
    expect(await service.cardsDashboards('2026-12')).toEqual({
      receita: 0,
      despesas: 0,
      saldo: 0,
    });
    expect(query.leftJoin).toHaveBeenCalledWith('m.estornoDe', 'o');
    expect(query.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('o.origem IN (:...operacionais)'),
    );
    expect(query.setParameters).toHaveBeenCalledWith({
      entrada: 'ENTRADA',
      saida: 'SAIDA',
      estorno: 'ESTORNO',
      operacionais: ['AVULSA', 'LIQUIDACAO'],
    });
  });
});
