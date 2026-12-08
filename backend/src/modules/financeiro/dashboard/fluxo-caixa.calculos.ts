import Big from 'big.js';
import { deslocarMes } from './visao-geral.calculos';

export interface TotaisMes {
  entradas: Big.BigSource;
  saidas: Big.BigSource;
}

export interface MesFluxo {
  mes: string;
  entradasRealizadas: string;
  saidasRealizadas: string;
  entradasPrevistas: string;
  saidasPrevistas: string;
  /** Realizado + previsto do mês. */
  resultado: string;
  /** Saldo no fim do mês: realizado no passado, projetado a partir do mês atual. */
  saldoFinal: string | null;
  saldoProjetado: boolean;
}

/** Meses da janela: `antes` meses antes até `depois` meses depois da referência. */
export const janelaMeses = (mes: string, antes = 5, depois = 6) =>
  Array.from({ length: antes + depois + 1 }, (_, i) =>
    deslocarMes(mes, i - antes),
  );

/**
 * Monta o fluxo mensal. Os previstos (`previstoPorMes`) seguem os filtros da
 * tela; o saldo projetado usa `previstoSaldoPorMes`, que considera todas as
 * contas em aberto a partir de hoje, inclusive meses anteriores à janela.
 */
export function montarFluxoMensal(p: {
  meses: string[];
  mesAtual: string;
  realizadoPorMes: Map<string, TotaisMes>;
  previstoPorMes: Map<string, TotaisMes>;
  saldoAntesDaJanela: Big.BigSource;
  variacaoSaldoPorMes: Map<string, Big.BigSource>;
  saldoHoje: Big.BigSource;
  projetar: boolean;
  previstoSaldoPorMes: Map<string, Big.BigSource>;
}): MesFluxo[] {
  let realizado = new Big(p.saldoAntesDaJanela);
  let projetado = new Big(p.saldoHoje);
  for (const [mes, valor] of p.previstoSaldoPorMes)
    if (mes >= p.mesAtual && mes < p.meses[0])
      projetado = projetado.plus(valor);

  return p.meses.map((mes) => {
    const r = p.realizadoPorMes.get(mes);
    const prev = p.previstoPorMes.get(mes);
    const entradasR = new Big(r?.entradas ?? 0);
    const saidasR = new Big(r?.saidas ?? 0);
    const entradasP = new Big(prev?.entradas ?? 0);
    const saidasP = new Big(prev?.saidas ?? 0);

    let saldoFinal: Big | null = null;
    let saldoProjetado = false;
    if (mes < p.mesAtual) {
      realizado = realizado.plus(p.variacaoSaldoPorMes.get(mes) ?? 0);
      saldoFinal = realizado;
    } else if (p.projetar) {
      projetado = projetado.plus(p.previstoSaldoPorMes.get(mes) ?? 0);
      saldoFinal = projetado;
      saldoProjetado = true;
    } else if (mes === p.mesAtual) {
      saldoFinal = new Big(p.saldoHoje);
    }

    return {
      mes,
      entradasRealizadas: entradasR.toFixed(2),
      saidasRealizadas: saidasR.toFixed(2),
      entradasPrevistas: entradasP.toFixed(2),
      saidasPrevistas: saidasP.toFixed(2),
      resultado: entradasR
        .plus(entradasP)
        .minus(saidasR)
        .minus(saidasP)
        .toFixed(2),
      saldoFinal: saldoFinal?.toFixed(2) ?? null,
      saldoProjetado,
    };
  });
}
