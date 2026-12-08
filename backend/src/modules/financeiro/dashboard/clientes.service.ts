import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import Big from 'big.js';
import { hoje as hojeFinanceiro } from '@/modules/financeiro/operacoes/financeiro.utils';
import type { ClientesQueryDto } from './dto/clientes-query.dto';
import {
  CONTAS_ABERTAS,
  DESPESA,
  MOVIMENTOS_CLASSIFICADOS,
  OPERACIONAL,
  Parametros,
  RECEITA,
  abertasEm,
  filtroBanco,
  filtroClassificacao,
  type FiltrosDashboard,
} from './dashboard.sql';
import {
  montarRanking,
  type PeriodoClientes,
  type Ranking,
  type ValorContraparte,
} from './clientes.calculos';
import { dataReferencia, type TipoConta } from './pagar-receber.calculos';
import { TipoCliente } from '@/modules/financeiro/cliente/cliente.enums';
import { deslocarMes, primeiroDia, ultimoDia } from './visao-geral.calculos';

/** Quantidade de contrapartes em cada ranking. */
export const LIMITE_RANKING = 10;

export interface EmAbertoContraparte {
  clienteId: number;
  nome: string;
  emAberto: string;
  vencido: string;
  quantidade: number;
  /** Dias de atraso da conta vencida mais antiga; zero sem vencidas. */
  maiorAtraso: number;
}

export interface Clientes {
  mes: string;
  periodo: PeriodoClientes;
  inicio: string;
  fim: string;
  inicioAnterior: string;
  fimAnterior: string;
  dataReferencia: string;
  filtroBancoIgnorado: boolean;
  clientes: Ranking;
  fornecedores: Ranking;
  devedores: EmAbertoContraparte[];
  credores: EmAbertoContraparte[];
}

type LinhaPeriodo = {
  clienteId: number | null;
  tipo: TipoCliente | null;
  nome: string | null;
  receitas: string;
  despesas: string;
  qtdReceitas: number;
  qtdDespesas: number;
};

@Injectable()
export class ClientesService {
  constructor(private readonly db: DataSource) {}

  async clientes(dto: ClientesQueryDto): Promise<Clientes> {
    const hoje = hojeFinanceiro();
    const periodo = dto.periodo ?? 1;
    const f: FiltrosDashboard = {
      contaBancariaId: dto.contaBancariaId,
      centroDeCustoId: dto.centroDeCustoId,
      planoDeContaId: dto.planoDeContaId,
      clienteId: dto.clienteId,
    };
    const inicio = primeiroDia(deslocarMes(dto.mes, 1 - periodo));
    const fim = ultimoDia(dto.mes);
    const inicioAnterior = primeiroDia(deslocarMes(dto.mes, 1 - 2 * periodo));
    const fimAnterior = ultimoDia(deslocarMes(dto.mes, -periodo));
    const referencia = dataReferencia(dto.mes, hoje);

    const [atual, anterior, abertos] = await Promise.all([
      this.porContraparte(inicio, fim, f),
      this.porContraparte(inicioAnterior, fimAnterior, f),
      this.emAberto(referencia, hoje, f),
    ]);

    const valores = (
      linhas: LinhaPeriodo[],
      tipo: 'receitas' | 'despesas',
    ): ValorContraparte[] =>
      linhas.map((l) => {
        // Cadastro só fornecedor não entra no ranking de clientes, e vice-versa.
        const foraDoPapel =
          l.tipo ===
          (tipo === 'receitas' ? TipoCliente.FORNECEDOR : TipoCliente.CLIENTE);
        return {
          clienteId: foraDoPapel ? null : l.clienteId,
          nome: foraDoPapel ? null : l.nome,
          valor: l[tipo],
          quantidade:
            tipo === 'receitas' ? Number(l.qtdReceitas) : Number(l.qtdDespesas),
        };
      });
    const abertosDe = (tipo: TipoConta) =>
      abertos
        .filter((l) => l.tipo === tipo)
        .slice(0, LIMITE_RANKING)
        .map((l) => ({
          clienteId: l.clienteId,
          nome: l.nome,
          emAberto: new Big(l.emAberto).toFixed(2),
          vencido: new Big(l.vencido).toFixed(2),
          quantidade: Number(l.quantidade),
          maiorAtraso: Math.max(0, Number(l.maiorAtraso)),
        }));

    return {
      mes: dto.mes,
      periodo,
      inicio,
      fim,
      inicioAnterior,
      fimAnterior,
      dataReferencia: referencia,
      filtroBancoIgnorado: !!f.contaBancariaId,
      clientes: montarRanking(
        valores(atual, 'receitas'),
        valores(anterior, 'receitas'),
        LIMITE_RANKING,
      ),
      fornecedores: montarRanking(
        valores(atual, 'despesas'),
        valores(anterior, 'despesas'),
        LIMITE_RANKING,
      ),
      devedores: abertosDe('RECEBER'),
      credores: abertosDe('PAGAR'),
    };
  }

  /**
   * Receitas e despesas operacionais por cliente ou fornecedor, com as regras da
   * DRE: regime de caixa, sem Ativo e Passivo. Na liquidação, vale o cliente da conta.
   */
  private porContraparte(inicio: string, fim: string, f: FiltrosDashboard) {
    const p = new Parametros();
    const condicoes = [
      `m.data BETWEEN ${p.add(inicio)} AND ${p.add(fim)}`,
      OPERACIONAL,
      `(p.codigo IS NULL OR split_part(p.codigo, '.', 1) IN ('3', '4'))`,
      ...filtroClassificacao(f, p),
      ...filtroBanco(f, p),
    ];
    return this.db.query<LinhaPeriodo[]>(
      `SELECT cl.id AS "clienteId", cl.tipo, COALESCE(NULLIF(cl."nomeFantasia", ''), cl."razaoSocial") AS nome,
         SUM(${RECEITA})::text AS receitas, SUM(${DESPESA})::text AS despesas,
         COUNT(*) FILTER (WHERE m.tipo = 'ENTRADA' AND m.origem <> 'ESTORNO')::int AS "qtdReceitas",
         COUNT(*) FILTER (WHERE m.tipo = 'SAIDA' AND m.origem <> 'ESTORNO')::int AS "qtdDespesas"
       ${MOVIMENTOS_CLASSIFICADOS}
       LEFT JOIN cliente cl ON cl.id = COALESCE(c."clienteId", m."clienteId")
       WHERE ${condicoes.join(' AND ')}
       GROUP BY cl.id, cl.tipo, 3`,
      p.valores,
    );
  }

  /** Valor em aberto por cliente na data de referência, do maior para o menor. */
  private emAberto(referencia: string, hoje: string, f: FiltrosDashboard) {
    const p = new Parametros();
    const ref = `${p.add(referencia)}::date`;
    return this.db.query<
      {
        tipo: TipoConta;
        clienteId: number;
        nome: string;
        emAberto: string;
        vencido: string;
        quantidade: number;
        maiorAtraso: number;
      }[]
    >(
      `SELECT c.tipo, cl.id AS "clienteId",
         COALESCE(NULLIF(cl."nomeFantasia", ''), cl."razaoSocial") AS nome,
         SUM(c."valorOriginal")::text AS "emAberto",
         COALESCE(SUM(c."valorOriginal") FILTER (WHERE c."dataVencimento" < ${ref}), 0)::text AS vencido,
         COUNT(*)::int AS quantidade,
         MAX(${ref} - c."dataVencimento")::int AS "maiorAtraso"
       ${CONTAS_ABERTAS}
       JOIN cliente cl ON cl.id = c."clienteId"
       WHERE ${abertasEm(ref, hoje, f, p).join(' AND ')}
       GROUP BY c.tipo, cl.id, 3
       ORDER BY SUM(c."valorOriginal") DESC, 3`,
      p.valores,
    );
  }
}
