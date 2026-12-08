import Big from 'big.js';
import dayjs from 'dayjs';

export interface PontoEvolucao {
  data: string;
  realizado: string | null;
  projetado: string | null;
}

export interface CategoriaDespesa {
  planoDeContaId: number | null;
  codigo: string | null;
  nome: string;
  valor: string;
}

export const primeiroDia = (mes: string) => `${mes}-01`;
export const ultimoDia = (mes: string) =>
  dayjs(`${mes}-01`).endOf('month').format('YYYY-MM-DD');
export const deslocarMes = (mes: string, meses: number) =>
  dayjs(`${mes}-01`).add(meses, 'month').format('YYYY-MM');
export const diaAnterior = (data: string) =>
  dayjs(data).subtract(1, 'day').format('YYYY-MM-DD');

const dias = (inicio: string, fim: string) => {
  const lista: string[] = [];
  for (let d = dayjs(inicio); !d.isAfter(fim, 'day'); d = d.add(1, 'day'))
    lista.push(d.format('YYYY-MM-DD'));
  return lista;
};

export function montarEvolucao(p: {
  inicio: string;
  fim: string;
  hoje: string;
  saldoAntesDoInicio: Big.BigSource;
  realizadoPorDia: Map<string, Big.BigSource>;
  saldoHoje: Big.BigSource;
  projetar: boolean;
  projetadoPorDia: Map<string, Big.BigSource>;
}): PontoEvolucao[] {
  const pontos: PontoEvolucao[] = [];
  let realizado = new Big(p.saldoAntesDoInicio);
  let projetado = new Big(p.saldoHoje);
  for (const [dia, valor] of p.projetadoPorDia)
    if (dia > p.hoje && dia < p.inicio) projetado = projetado.plus(valor);
  for (const dia of dias(p.inicio, p.fim)) {
    if (dia <= p.hoje) {
      realizado = realizado.plus(p.realizadoPorDia.get(dia) ?? 0);
      pontos.push({
        data: dia,
        realizado: realizado.toFixed(2),
        projetado: dia === p.hoje && p.projetar ? realizado.toFixed(2) : null,
      });
    } else if (p.projetar) {
      projetado = projetado.plus(p.projetadoPorDia.get(dia) ?? 0);
      pontos.push({
        data: dia,
        realizado: null,
        projetado: projetado.toFixed(2),
      });
    }
  }
  return pontos;
}

export function agruparCategorias(
  linhas: CategoriaDespesa[],
  limite = 5,
): CategoriaDespesa[] {
  const positivas = linhas
    .filter((l) => new Big(l.valor).gt(0))
    .sort((a, b) => new Big(b.valor).cmp(a.valor));
  if (positivas.length <= limite + 1)
    return positivas.map((l) => ({ ...l, valor: new Big(l.valor).toFixed(2) }));
  const outras = positivas
    .slice(limite)
    .reduce((soma, l) => soma.plus(l.valor), new Big(0));
  return [
    ...positivas
      .slice(0, limite)
      .map((l) => ({ ...l, valor: new Big(l.valor).toFixed(2) })),
    {
      planoDeContaId: null,
      codigo: null,
      nome: 'Outras',
      valor: outras.toFixed(2),
    },
  ];
}
