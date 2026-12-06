import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import Big from 'big.js';
import type {
  Comparacao,
  VisaoGeralQueryDto,
} from './dto/visao-geral-query.dto';
import {
  DESPESA,
  MOVIMENTOS_CLASSIFICADOS,
  OPERACIONAL,
  Parametros,
  RECEITA,
  filtroBanco,
  filtroClassificacao,
  type FiltrosDashboard,
} from './dashboard.sql';
import {
  montarDre,
  type LinhaDre,
  type PlanoDre,
  type ValorPlanoMes,
} from './resultado.calculos';
import { deslocarMes, primeiroDia, ultimoDia } from './visao-geral.calculos';

/** Quantidade de meses exibidos, terminando no mês selecionado. */
export const MESES_RESULTADO = 6;

// Juros e multas da liquidação, com o mesmo sinal da movimentação.
const ENCARGOS = `(COALESCE(l.juros, 0) + COALESCE(l.multa, 0))`;
const ENCARGOS_ENTRADA = RECEITA.replaceAll('m.valor', ENCARGOS);
const ENCARGOS_SAIDA = DESPESA.replaceAll('m.valor', ENCARGOS);

export interface ResultadoCentro {
  centroDeCustoId: number | null;
  nome: string;
  receitas: string;
  despesas: string;
  resultado: string;
}

export interface Resultado {
  mes: string;
  meses: string[];
  comparacao: { mes: string; tipo: Comparacao } | null;
  linhas: LinhaDre[];
  centros: ResultadoCentro[];
}

@Injectable()
export class ResultadoService {
  constructor(private readonly db: DataSource) {}

  async resultado(dto: VisaoGeralQueryDto): Promise<Resultado> {
    const f: FiltrosDashboard = {
      contaBancariaId: dto.contaBancariaId,
      centroDeCustoId: dto.centroDeCustoId,
      planoDeContaId: dto.planoDeContaId,
      clienteId: dto.clienteId,
    };
    const meses = Array.from({ length: MESES_RESULTADO }, (_, i) =>
      deslocarMes(dto.mes, i - MESES_RESULTADO + 1),
    );
    const comparar = dto.comparar ?? 'nenhuma';
    const mesComparacao =
      comparar === 'anterior'
        ? deslocarMes(dto.mes, -1)
        : comparar === 'ano-anterior'
          ? deslocarMes(dto.mes, -12)
          : null;

    const [planos, valores, comparacao, centros] = await Promise.all([
      this.db.query<PlanoDre[]>(
        `SELECT id, codigo, nome FROM plano_de_conta
         WHERE codigo IN ('3', '4') OR codigo LIKE '3.%' OR codigo LIKE '4.%'`,
      ),
      this.valores(primeiroDia(meses[0]), ultimoDia(dto.mes), f),
      // Fora da janela (ano anterior), o mês de comparação é consultado à parte.
      mesComparacao && !meses.includes(mesComparacao)
        ? this.valores(primeiroDia(mesComparacao), ultimoDia(mesComparacao), f)
        : Promise.resolve([]),
      this.centros(dto.mes, f),
    ]);

    return {
      mes: dto.mes,
      meses,
      comparacao: mesComparacao ? { mes: mesComparacao, tipo: comparar } : null,
      linhas: montarDre({
        meses,
        mesComparacao,
        planos,
        valores: [...valores, ...comparacao],
      }),
      centros,
    };
  }

  private valores(inicio: string, fim: string, f: FiltrosDashboard) {
    const p = new Parametros();
    const condicoes = [
      `m.data BETWEEN ${p.add(inicio)} AND ${p.add(fim)}`,
      OPERACIONAL,
      ...filtroClassificacao(f, p),
      ...filtroBanco(f, p),
    ];
    return this.db.query<ValorPlanoMes[]>(
      `SELECT p.codigo, to_char(m.data, 'YYYY-MM') AS mes,
         SUM(${RECEITA})::text AS entradas,
         SUM(${DESPESA})::text AS saidas,
         SUM(${ENCARGOS_ENTRADA})::text AS "encargosEntradas",
         SUM(${ENCARGOS_SAIDA})::text AS "encargosSaidas"
       ${MOVIMENTOS_CLASSIFICADOS}
       WHERE ${condicoes.join(' AND ')}
       GROUP BY p.codigo, 2`,
      p.valores,
    );
  }

  /** Receitas, despesas e resultado do mês por centro de custo (sem Ativo e Passivo). */
  private async centros(mes: string, f: FiltrosDashboard) {
    const p = new Parametros();
    const condicoes = [
      `m.data BETWEEN ${p.add(primeiroDia(mes))} AND ${p.add(ultimoDia(mes))}`,
      OPERACIONAL,
      `(p.codigo IS NULL OR split_part(p.codigo, '.', 1) IN ('3', '4'))`,
      ...filtroClassificacao(f, p),
      ...filtroBanco(f, p),
    ];
    const linhas = await this.db.query<
      {
        centroDeCustoId: number | null;
        nome: string | null;
        receitas: string;
        despesas: string;
      }[]
    >(
      `SELECT cc.id AS "centroDeCustoId", cc.nome,
         SUM(${RECEITA})::text AS receitas, SUM(${DESPESA})::text AS despesas
       ${MOVIMENTOS_CLASSIFICADOS}
       LEFT JOIN centro_de_custo cc ON cc.id = COALESCE(c."centroDeCustoId", m."centroDeCustoId")
       WHERE ${condicoes.join(' AND ')}
       GROUP BY cc.id, cc.nome`,
      p.valores,
    );
    return linhas
      .map((l) => {
        const receitas = new Big(l.receitas);
        const despesas = new Big(l.despesas);
        return {
          centroDeCustoId: l.centroDeCustoId,
          nome: l.nome ?? 'Sem centro de custo',
          receitas: receitas.toFixed(2),
          despesas: despesas.toFixed(2),
          resultado: receitas.minus(despesas).toFixed(2),
        };
      })
      .filter((l) => !(Number(l.receitas) === 0 && Number(l.despesas) === 0))
      .sort((a, b) => new Big(b.resultado).cmp(a.resultado));
  }
}
