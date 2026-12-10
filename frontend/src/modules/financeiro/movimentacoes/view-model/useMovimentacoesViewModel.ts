import { useEffect, useState } from "react";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import debounce from "lodash/debounce";
import type { DateRange } from "react-day-picker";
import { useAuth } from "@/auth/useAuth";
import { mensagemDeErro } from "@/lib/erros";
import { invalidarFinanceiro } from "@/lib/invalidar";
import { chaves, RECURSOS } from "@/lib/query-keys";
import { api as pessoasApi } from "@/modules/configuracoes/pessoas/model/clientes";
import { useBancos } from "@/modules/financeiro/queries/lookups";
import type { ContaBancaria } from "@/modules/financeiro/contas-bancarias/model/contas-bancarias";
import {
  consultar,
  dataFormatada,
  filtrosIniciais,
  listar,
  moeda,
  moedaCentavos,
  origens,
  resumir,
  tipos,
  totaisResumo,
  validarPeriodo,
  type Filtros,
  type TipoMovimento,
} from "../model/movimentacoes";

function useConsulta<T>(
  chave: readonly unknown[],
  buscar: (signal: AbortSignal) => Promise<T>,
  paginada = false,
) {
  const q = useQuery({
    queryKey: chave,
    queryFn: ({ signal }) => buscar(signal),
    placeholderData: paginada ? keepPreviousData : undefined,
  });
  return {
    dados: q.data,
    erro: q.isError
      ? mensagemDeErro(q.error, "Não foi possível carregar os dados.")
      : undefined,
    carregando: q.isPending,
    recarregar: () => void q.refetch(),
  };
}

export const useMovimentacoesViewModel = () => {
  const { request } = useAuth();
  const queryClient = useQueryClient();
  const [filtros, setFiltros] = useState(filtrosIniciais);
  const [consulta, setConsulta] = useState(() => ({ filtros, page: 1 }));
  const [modal, setModal] = useState<{
    id: number;
    focoRetorno: HTMLElement;
  } | null>(null);
  const [lancamento, setLancamento] = useState<{
    tipo: TipoMovimento;
    focoRetorno: HTMLElement;
  } | null>(null);
  const [menuLancamento, setMenuLancamento] = useState(false);
  const erroPeriodo = validarPeriodo(filtros);
  const atualizar = useState(() =>
    debounce(
      (f: Filtros) =>
        setConsulta((atual) =>
          atual.filtros === f ? atual : { filtros: f, page: 1 },
        ),
      400,
    ),
  )[0];
  useEffect(() => {
    if (!validarPeriodo(filtros)) atualizar(filtros);
    return () => atualizar.cancel();
  }, [filtros, atualizar]);
  const lista = useConsulta(
    [RECURSOS.movimentacoes, "lista", consulta.filtros, consulta.page],
    (signal) => listar(request, consulta.filtros, consulta.page, signal),
    true,
  );
  const resumo = useConsulta(
    [RECURSOS.movimentacoes, "resumo", consulta.filtros],
    (signal) => resumir(request, consulta.filtros, signal),
  );
  const bancosQuery = useBancos();
  const bancos = {
    dados: bancosQuery.data,
    carregando: bancosQuery.isPending,
    erro: bancosQuery.isError ? mensagemDeErro(bancosQuery.error) : undefined,
    recarregar: () => void bancosQuery.refetch(),
  };
  const nomeBanco = (id: number | null) =>
    id === null
      ? "—"
      : (bancos.dados?.find((b) => b.id === id)?.nome ?? `Conta #${id}`);
  const total = totaisResumo(resumo.dados ?? []);
  return {
    filtros,
    lancamento,
    menuLancamento,
    setMenuLancamento,
    abrirLancamento: (tipo: TipoMovimento) => {
      const focoRetorno = document.getElementById("lancar-movimentacao");
      if (!focoRetorno) return;
      setMenuLancamento(false);
      setLancamento({ tipo, focoRetorno });
    },
    fecharLancamento: () => setLancamento(null),
    lancamentoSalvo: () => {
      setLancamento(null);
      void invalidarFinanceiro(queryClient);
    },
    erroPeriodo,
    lista,
    resumo,
    bancos,
    modal,
    alterarFiltro: <K extends keyof Filtros>(campo: K, valor: Filtros[K]) =>
      setFiltros((f) => ({ ...f, [campo]: valor })),
    periodo: {
      from: filtros.dataInicial
        ? dayjs(filtros.dataInicial).toDate()
        : undefined,
      to: filtros.dataFinal ? dayjs(filtros.dataFinal).toDate() : undefined,
    },
    periodoTexto: filtros.dataInicial
      ? `${dataFormatada(filtros.dataInicial)} — ${filtros.dataFinal ? dataFormatada(filtros.dataFinal) : "Selecione o fim"}`
      : "Selecionar período",
    alterarPeriodo: (p: DateRange | undefined) =>
      setFiltros((f) => ({
        ...f,
        dataInicial: p?.from ? dayjs(p.from).format("YYYY-MM-DD") : "",
        dataFinal: p?.to ? dayjs(p.to).format("YYYY-MM-DD") : "",
      })),
    opcoesBancos: (bancos.dados ?? []).map((b) => ({
      id: b.id,
      label: `${b.nome}${b.isActive ? "" : " (inativa)"}`,
      isActive: b.isActive,
    })),
    linhas: (lista.dados?.data ?? []).map((m) => ({
      ...m,
      dataTexto: dataFormatada(m.data),
      valorTexto: moeda(m.valor),
      tipoTexto: tipos[m.tipo],
      origemTexto: origens[m.origem],
      bancoOrigem: nomeBanco(m.contaOrigemId),
      bancoDestino: nomeBanco(m.contaDestinoId),
    })),
    totais: {
      ENTRADA: moedaCentavos(total.ENTRADA),
      SAIDA: moedaCentavos(total.SAIDA),
      TRANSFERENCIA: moedaCentavos(total.TRANSFERENCIA),
    },
    page: consulta.page,
    mudarPagina: (page: number) => setConsulta((c) => ({ ...c, page })),
    abrirDetalhes: (id: number, focoRetorno: HTMLElement) =>
      setModal({ id, focoRetorno }),
    fecharDetalhes: () => setModal(null),
  };
};
export type MovimentacoesViewModel = ReturnType<
  typeof useMovimentacoesViewModel
>;

export const useMovimentoDetalhesViewModel = (
  id: number,
  bancos: ContaBancaria[] | undefined,
) => {
  const { request } = useAuth();
  const consulta = useConsulta([RECURSOS.movimentacoes, "id", id], (signal) =>
    consultar(request, id, signal),
  );
  const m = consulta.dados;
  const pessoaId = m?.clienteId ?? undefined;
  const pessoa = useQuery({
    queryKey: chaves.detalhe(RECURSOS.pessoas, pessoaId),
    queryFn: ({ signal }) => pessoaId === undefined
      ? Promise.resolve(null)
      : pessoasApi.consultar(request, pessoaId, signal),
    enabled: pessoaId !== undefined,
  });
  const nomeBanco = (id: number | null) =>
    id === null
      ? "—"
      : (bancos?.find((b) => b.id === id)?.nome ?? `Conta #${id}`);
  return {
    ...consulta,
    campos: m
      ? [
          ["Data", dataFormatada(m.data)],
          ["Descrição", m.descricao],
          ["Tipo", tipos[m.tipo]],
          ["Origem", origens[m.origem]],
          ["Valor", moeda(m.valor)],
          ["Conta de origem", nomeBanco(m.contaOrigemId)],
          ["Conta de destino", nomeBanco(m.contaDestinoId)],
          [
            "Conta vinculada",
            m.liquidacao
              ? `#${m.liquidacao.contaId}${m.liquidacao.conta?.descricao ? ` · ${m.liquidacao.conta.descricao}` : ""}`
              : "—",
          ],
          ["Liquidação", m.liquidacaoId ?? "—"],
          ["Movimentação original", m.estornoDeId ?? "—"],
          ["Pessoa", pessoa.data?.razaoSocial ?? (pessoaId === undefined ? "—" : `#${pessoaId}`)],
          ["Plano de contas (ID)", m.planoDeContaId ?? "—"],
          ["Centro de custo (ID)", m.centroDeCustoId ?? "—"],
          ["Forma de recebimento (ID)", m.formaRecebimentoId ?? "—"],
          ["Criado por (ID)", m.criadoPorId],
          ["Criado em", dayjs(m.criadoEm).format("DD/MM/YYYY HH:mm")],
        ]
      : [],
  };
};
