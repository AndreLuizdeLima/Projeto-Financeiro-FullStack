import { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";
import { mensagemDeErro } from "@/lib/erros";
import {
  useBancos,
  useCentros,
  useClientes,
  usePlanos,
} from "@/modules/financeiro/queries/lookups";
import {
  FILTROS_ID,
  montarOpcoesFiltros,
  deslocarMes,
  escreverFiltros,
  lerFiltros,
  mesAtual,
  mesPorExtenso,
  type FiltrosDashboard,
} from "../model/filtros";

export const useDashboardViewModel = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filtros = useMemo(() => lerFiltros(searchParams), [searchParams]);
  useEffect(() => {
    const normalizada = escreverFiltros(searchParams, filtros);
    if (normalizada.toString() !== searchParams.toString())
      setSearchParams(normalizada, { replace: true });
  }, [filtros, searchParams, setSearchParams]);

  const bancos = useBancos();
  const centros = useCentros();
  const planos = usePlanos();
  const clientes = useClientes();
  const consultas = [bancos, centros, planos, clientes];
  const opcoes = useMemo(
    () =>
      bancos.data && centros.data && planos.data && clientes.data
        ? montarOpcoesFiltros({
            bancos: bancos.data,
            centros: centros.data,
            planos: planos.data,
            clientes: clientes.data.filter((pessoa) => pessoa.tipo !== null),
          })
        : montarOpcoesFiltros({
            bancos: [],
            centros: [],
            planos: [],
            clientes: [],
          }),
    [bancos.data, centros.data, planos.data, clientes.data],
  );
  const erroQuery = consultas.find((q) => q.isError)?.error;

  const alterar = useCallback(
    (parcial: Partial<FiltrosDashboard>) =>
      setSearchParams((params) =>
        escreverFiltros(params, { ...lerFiltros(params), ...parcial }),
      ),
    [setSearchParams],
  );

  const filtrosAtivos =
    FILTROS_ID.filter((id) => filtros[id] !== null).length +
    (filtros.comparar !== "nenhuma" ? 1 : 0);

  return {
    filtros,
    periodo: mesPorExtenso(filtros.mes),
    noMesAtual: filtros.mes === mesAtual(),
    opcoes,
    carregandoOpcoes: consultas.some((q) => q.isPending),
    erroOpcoes: erroQuery
      ? mensagemDeErro(
          erroQuery,
          "Não foi possível carregar as opções dos filtros.",
        )
      : undefined,
    filtrosAtivos,
    alterar,
    mesAnterior: () => alterar({ mes: deslocarMes(filtros.mes, -1) }),
    proximoMes: () => alterar({ mes: deslocarMes(filtros.mes, 1) }),
    irParaMesAtual: () => alterar({ mes: mesAtual() }),
    limparFiltros: () =>
      alterar({
        contaBancariaId: null,
        centroDeCustoId: null,
        planoDeContaId: null,
        clienteId: null,
        comparar: "nenhuma",
      }),
    tentarNovamente: () =>
      consultas.filter((q) => q.isError).forEach((q) => void q.refetch()),
  };
};

export type DashboardViewModel = ReturnType<typeof useDashboardViewModel>;
