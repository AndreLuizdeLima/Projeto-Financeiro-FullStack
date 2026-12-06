import dayjs from "dayjs";
import "dayjs/locale/pt-br";

export const ABAS = {
  "visao-geral": "Visão geral",
  "fluxo-de-caixa": "Fluxo de caixa",
  resultado: "Resultado",
  "pagar-receber": "Pagar e receber",
  clientes: "Clientes e fornecedores",
} as const;
export type Aba = keyof typeof ABAS;

export const COMPARACOES = {
  nenhuma: "Sem comparação",
  anterior: "Período anterior",
  "ano-anterior": "Mesmo período do ano anterior",
} as const;
export type Comparacao = keyof typeof COMPARACOES;

export type FiltrosDashboard = {
  aba: Aba;
  mes: string;
  contaBancariaId: number | null;
  centroDeCustoId: number | null;
  planoDeContaId: number | null;
  clienteId: number | null;
  comparar: Comparacao;
};
export type FiltroId = keyof Pick<
  FiltrosDashboard,
  "contaBancariaId" | "centroDeCustoId" | "planoDeContaId" | "clienteId"
>;
export const FILTROS_ID: FiltroId[] = [
  "contaBancariaId",
  "centroDeCustoId",
  "planoDeContaId",
  "clienteId",
];

const MES = /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/;
const idValido = (valor: string | null) =>
  valor && /^[1-9]\d{0,9}$/.test(valor) ? Number(valor) : null;
const chave = <T extends string>(
  valor: string | null,
  opcoes: Record<T, string>,
  padrao: T,
): T => (valor && valor in opcoes ? (valor as T) : padrao);

export const mesAtual = () => dayjs().format("YYYY-MM");

export const lerFiltros = (params: URLSearchParams): FiltrosDashboard => {
  const mes = params.get("mes");
  return {
    aba: chave(params.get("aba"), ABAS, "visao-geral"),
    mes: mes && MES.test(mes) ? mes : mesAtual(),
    contaBancariaId: idValido(params.get("contaBancariaId")),
    centroDeCustoId: idValido(params.get("centroDeCustoId")),
    planoDeContaId: idValido(params.get("planoDeContaId")),
    clienteId: idValido(params.get("clienteId")),
    comparar: chave(params.get("comparar"), COMPARACOES, "nenhuma"),
  };
};

export const escreverFiltros = (
  params: URLSearchParams,
  filtros: FiltrosDashboard,
) => {
  const proximo = new URLSearchParams(params);
  const definir = (nome: string, valor: string | null, padrao?: string) => {
    if (valor === null || valor === padrao) proximo.delete(nome);
    else proximo.set(nome, valor);
  };
  definir("aba", filtros.aba, "visao-geral");
  definir("mes", filtros.mes);
  for (const id of FILTROS_ID)
    definir(id, filtros[id] === null ? null : String(filtros[id]));
  definir("comparar", filtros.comparar, "nenhuma");
  return proximo;
};

export const deslocarMes = (mes: string, meses: number) =>
  dayjs(`${mes}-01`).add(meses, "month").format("YYYY-MM");

export const mesPorExtenso = (mes: string) => {
  const texto = dayjs(`${mes}-01`).locale("pt-br").format("MMMM [de] YYYY");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

export type OpcaoFiltro = { id: number; label: string; isActive: boolean };
export type OpcoesFiltros = Record<FiltroId, OpcaoFiltro[]>;

type ComNome = { id: number; nome: string; isActive: boolean };
type Plano = ComNome & { codigo: string };
type Cliente = { id: number; razaoSocial: string; isActive: boolean };

export const montarOpcoesFiltros = (dados: {
  bancos: ComNome[];
  centros: ComNome[];
  planos: Plano[];
  clientes: Cliente[];
}): OpcoesFiltros => {
  const { bancos, centros, planos, clientes } = dados;
  const porNome = (a: OpcaoFiltro, b: OpcaoFiltro) =>
    a.label.localeCompare(b.label, "pt-BR");
  const opcao = (id: number, label: string, isActive: boolean) => ({
    id,
    label: isActive ? label : `${label} (inativo)`,
    isActive: true,
  });
  return {
    contaBancariaId: bancos
      .map((b) => opcao(b.id, b.nome, b.isActive))
      .sort(porNome),
    centroDeCustoId: centros
      .map((c) => opcao(c.id, c.nome, c.isActive))
      .sort(porNome),
    planoDeContaId: [...planos]
      .sort((a, b) =>
        a.codigo.localeCompare(b.codigo, undefined, { numeric: true }),
      )
      .map((p) => opcao(p.id, `${p.codigo} · ${p.nome}`, p.isActive)),
    clienteId: clientes
      .map((c) => opcao(c.id, c.razaoSocial, c.isActive))
      .sort(porNome),
  };
};
