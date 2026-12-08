import Big from 'big.js';

export interface PlanoDre {
  id: number;
  codigo: string;
  nome: string;
}

/** Totais de movimentações por plano de contas e mês (valores brutos). */
export interface ValorPlanoMes {
  codigo: string | null;
  mes: string;
  entradas: Big.BigSource;
  saidas: Big.BigSource;
  /** Juros e multas contidos nas entradas e saídas acima. */
  encargosEntradas: Big.BigSource;
  encargosSaidas: Big.BigSource;
}

export type TipoLinha = 'grupo' | 'conta' | 'subtotal' | 'total' | 'info';

export interface LinhaDre {
  chave: string;
  tipo: TipoLinha;
  nivel: number;
  codigo: string | null;
  nome: string;
  /** 1 soma no resultado, -1 subtrai, 0 apenas informativa. */
  sinal: 1 | -1 | 0;
  valores: string[];
  total: string;
  comparacao: string | null;
}

const compararCodigos = (a: string, b: string) => {
  const sa = a.split('.').map(Number);
  const sb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(sa.length, sb.length); i++) {
    const d = (sa[i] ?? -1) - (sb[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
};

const ancestrais = (codigo: string) =>
  codigo.split('.').map((_, i, partes) => partes.slice(0, i + 1).join('.'));

/**
 * Monta a DRE gerencial em regime de caixa. Receitas (raiz 3) e despesas
 * (raiz 4) seguem a árvore do plano de contas pelo valor principal; juros e
 * multas das liquidações vão para o resultado financeiro. Movimentações em
 * Ativo e Passivo ficam fora do resultado, em linhas informativas.
 */
export function montarDre(p: {
  meses: string[];
  mesComparacao: string | null;
  planos: PlanoDre[];
  valores: ValorPlanoMes[];
}): LinhaDre[] {
  const colunas = p.mesComparacao ? [...p.meses, p.mesComparacao] : p.meses;
  const zeros = () => colunas.map(() => new Big(0));
  const porCodigo = new Map<string, Big[]>();
  const acumulado = (chave: string) => {
    if (!porCodigo.has(chave)) porCodigo.set(chave, zeros());
    return porCodigo.get(chave)!;
  };
  const somar = (alvo: Big[], i: number, valor: Big) => {
    alvo[i] = alvo[i].plus(valor);
  };

  const semClassReceita = zeros();
  const semClassDespesa = zeros();
  const jurosRecebidos = zeros();
  const jurosPagos = zeros();
  const ativoPassivoEntradas = zeros();
  const ativoPassivoSaidas = zeros();

  for (const v of p.valores) {
    // O mês de comparação pode também ser uma coluna da janela (mês anterior).
    for (const i of colunas.flatMap((c, j) => (c === v.mes ? [j] : []))) {
      const encE = new Big(v.encargosEntradas);
      const encS = new Big(v.encargosSaidas);
      const principalE = new Big(v.entradas).minus(encE);
      const principalS = new Big(v.saidas).minus(encS);
      somar(jurosRecebidos, i, encE);
      somar(jurosPagos, i, encS);
      const raiz = v.codigo?.split('.')[0] ?? null;
      if (raiz === '3' || raiz === '4') {
        const liquido =
          raiz === '3'
            ? principalE.minus(principalS)
            : principalS.minus(principalE);
        for (const codigo of ancestrais(v.codigo!))
          somar(acumulado(codigo), i, liquido);
      } else if (raiz === null) {
        somar(semClassReceita, i, principalE);
        somar(semClassDespesa, i, principalS);
      } else {
        somar(ativoPassivoEntradas, i, principalE);
        somar(ativoPassivoSaidas, i, principalS);
      }
    }
  }

  const linha = (
    chave: string,
    tipo: TipoLinha,
    nivel: number,
    codigo: string | null,
    nome: string,
    sinal: 1 | -1 | 0,
    valores: Big[],
  ): LinhaDre => ({
    chave,
    tipo,
    nivel,
    codigo,
    nome,
    sinal,
    valores: valores.slice(0, p.meses.length).map((v) => v.toFixed(2)),
    total: valores
      .slice(0, p.meses.length)
      .reduce((s, v) => s.plus(v), new Big(0))
      .toFixed(2),
    comparacao: p.mesComparacao ? valores[p.meses.length].toFixed(2) : null,
  });
  const temValor = (valores: Big[]) => valores.some((v) => !v.eq(0));
  const soma = (a: Big[], b: Big[], sinal = 1) =>
    a.map((v, i) => (sinal === 1 ? v.plus(b[i]) : v.minus(b[i])));

  const linhas: LinhaDre[] = [];
  const grupos = [
    {
      raiz: '3',
      nome: 'Receitas operacionais',
      sinal: 1 as const,
      semClass: semClassReceita,
    },
    {
      raiz: '4',
      nome: 'Despesas operacionais',
      sinal: -1 as const,
      semClass: semClassDespesa,
    },
  ];
  const totaisGrupo: Big[][] = [];
  for (const g of grupos) {
    const total = soma(acumulado(g.raiz), g.semClass);
    totaisGrupo.push(total);
    linhas.push(
      linha(`grupo-${g.raiz}`, 'grupo', 0, g.raiz, g.nome, g.sinal, total),
    );
    const contas = p.planos
      .filter((pl) => pl.codigo.startsWith(`${g.raiz}.`))
      .sort((a, b) => compararCodigos(a.codigo, b.codigo));
    for (const conta of contas) {
      const valores = porCodigo.get(conta.codigo);
      if (!valores || !temValor(valores)) continue;
      linhas.push(
        linha(
          `plano-${conta.id}`,
          'conta',
          conta.codigo.split('.').length - 1,
          conta.codigo,
          conta.nome,
          g.sinal,
          valores,
        ),
      );
    }
    if (temValor(g.semClass))
      linhas.push(
        linha(
          `sem-classificacao-${g.raiz}`,
          'conta',
          1,
          null,
          'Sem classificação',
          g.sinal,
          g.semClass,
        ),
      );
  }

  const operacional = soma(totaisGrupo[0], totaisGrupo[1], -1);
  linhas.push(
    linha(
      'resultado-operacional',
      'subtotal',
      0,
      null,
      'Resultado operacional',
      0,
      operacional,
    ),
  );

  const financeiro = soma(jurosRecebidos, jurosPagos, -1);
  linhas.push(
    linha(
      'resultado-financeiro',
      'grupo',
      0,
      null,
      'Resultado financeiro',
      1,
      financeiro,
    ),
  );
  linhas.push(
    linha(
      'juros-recebidos',
      'conta',
      1,
      null,
      'Juros e multas recebidos',
      1,
      jurosRecebidos,
    ),
  );
  linhas.push(
    linha(
      'juros-pagos',
      'conta',
      1,
      null,
      'Juros e multas pagos',
      -1,
      jurosPagos,
    ),
  );

  linhas.push(
    linha(
      'resultado-liquido',
      'total',
      0,
      null,
      'Resultado líquido',
      0,
      soma(operacional, financeiro),
    ),
  );

  if (temValor(ativoPassivoEntradas))
    linhas.push(
      linha(
        'ativo-passivo-entradas',
        'info',
        0,
        null,
        'Entradas em Ativo e Passivo (fora do resultado)',
        0,
        ativoPassivoEntradas,
      ),
    );
  if (temValor(ativoPassivoSaidas))
    linhas.push(
      linha(
        'ativo-passivo-saidas',
        'info',
        0,
        null,
        'Saídas em Ativo e Passivo (fora do resultado)',
        0,
        ativoPassivoSaidas,
      ),
    );

  return linhas;
}
