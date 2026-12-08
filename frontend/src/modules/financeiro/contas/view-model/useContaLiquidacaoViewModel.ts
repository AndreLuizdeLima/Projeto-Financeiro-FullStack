import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { ApiError } from "@/lib/http";
import { mensagemDeErro } from "@/lib/erros";
import { RECURSOS } from "@/lib/query-keys";
import { useBancos, useFormas } from "@/modules/financeiro/queries/lookups";
import { toast } from "@/components/ui/toast";
import { formatarData, formatarValor, type TipoConta } from "../model/contas";
import {
  montarOpcoesLiquidacao,
  consultarPreviaLiquidacao,
  liquidarConta,
} from "../model/conta-liquidacao";

export type ContaLiquidacaoProps = {
  id: number;
  tipo: TipoConta;
  focoRetorno: HTMLElement;
  fechar: () => void;
  aoConcluir: () => void;
  aoAtualizar: () => void;
};
const mensagem = (erro: unknown) => mensagemDeErro(erro);

export const useContaLiquidacaoViewModel = ({
  id,
  tipo,
  fechar,
  aoConcluir,
  aoAtualizar,
}: ContaLiquidacaoProps) => {
  const { request, getGeneration } = useAuth();
  const [dataPagamento, setDataPagamento] = useState<string>();
  const [bancoId, setBancoId] = useState<number | null>(null);
  const [formaId, setFormaId] = useState<number | null>(null);
  const [erros, setErros] = useState<{ banco?: string; forma?: string }>({});
  const [erroSalvar, setErroSalvar] = useState("");
  const [salvando, setSalvando] = useState(false);
  const ocupado = useRef(false);
  const montado = useRef(false);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  // A prévia calcula juros e multa na data: nunca vem do cache.
  const previaQuery = useQuery({
    queryKey: [RECURSOS.contas, "previa", id, dataPagamento],
    queryFn: async ({ signal }) => {
      const dados = await consultarPreviaLiquidacao(
        request,
        id,
        signal,
        dataPagamento,
      );
      if (dados.conta.tipo !== tipo)
        throw new ApiError(409, "Esta conta não pertence ao tipo desta tela.");
      return dados;
    },
    staleTime: 0,
    gcTime: 0,
  });
  const previa = previaQuery.data;
  const erroPreviaBruto = previaQuery.isError ? previaQuery.error : undefined;
  const bloqueada =
    erroPreviaBruto instanceof ApiError &&
    (erroPreviaBruto.status === 409 || erroPreviaBruto.status === 404);
  useEffect(() => {
    if (bloqueada) aoAtualizar();
  }, [bloqueada, aoAtualizar]);

  // Mantém a identificação da conta visível enquanto a prévia recalcula.
  const [ultimaPrevia, setUltimaPrevia] = useState(previa);
  if (previa && previa !== ultimaPrevia) setUltimaPrevia(previa);
  const identificacao = previa ?? ultimaPrevia;

  const bancosQuery = useBancos();
  const formasQuery = useFormas();
  const opcoes = useMemo(
    () =>
      bancosQuery.data && formasQuery.data
        ? montarOpcoesLiquidacao(bancosQuery.data, formasQuery.data)
        : undefined,
    [bancosQuery.data, formasQuery.data],
  );
  const erroOpcoesBruto = bancosQuery.isError
    ? bancosQuery.error
    : formasQuery.isError
      ? formasQuery.error
      : undefined;
  const semBancos = !!opcoes && !opcoes.bancos.length;
  const semFormas = !!opcoes && !opcoes.formas.length;
  const podeConfirmar =
    !!previa && !!opcoes && !semBancos && !semFormas && !salvando;
  const resumo = useMemo(
    () =>
      previa
        ? [
            {
              label: "Valor original",
              valor: formatarValor(previa.valorOriginal),
            },
            { label: "Dias de atraso", valor: String(previa.diasAtraso) },
            { label: "Juros", valor: formatarValor(previa.juros) },
            { label: "Multa", valor: formatarValor(previa.multa) },
          ]
        : [],
    [previa],
  );

  const alterarData = useCallback((data: string) => {
    if (ocupado.current) return;
    setDataPagamento(data);
    setErroSalvar("");
  }, []);
  const alterarBanco = useCallback((id: number | null) => {
    if (ocupado.current) return;
    setBancoId(id);
    setErros((atual) => ({ ...atual, banco: undefined }));
    setErroSalvar("");
  }, []);
  const alterarForma = useCallback((id: number | null) => {
    if (ocupado.current) return;
    setFormaId(id);
    setErros((atual) => ({ ...atual, forma: undefined }));
    setErroSalvar("");
  }, []);
  const tentarPrevia = useCallback(() => {
    if (!ocupado.current) void previaQuery.refetch();
  }, [previaQuery]);
  const tentarOpcoes = useCallback(() => {
    if (ocupado.current) return;
    if (bancosQuery.isError) void bancosQuery.refetch();
    if (formasQuery.isError) void formasQuery.refetch();
  }, [bancosQuery, formasQuery]);
  const voltar = useCallback(() => {
    if (ocupado.current) return;
    fechar();
  }, [fechar]);

  const confirmar = useCallback(async () => {
    if (ocupado.current || !podeConfirmar || !previa || !opcoes) return;
    const bancoValido = opcoes.bancos.some(
      (b) => b.id === bancoId && b.isActive,
    );
    const formaValida = opcoes.formas.some(
      (f) => f.id === formaId && f.isActive,
    );
    setErros({
      banco: bancoValido ? undefined : "Selecione uma conta bancária ativa.",
      forma: formaValida ? undefined : "Selecione uma forma ativa.",
    });
    if (!bancoValido || !formaValida || bancoId === null || formaId === null)
      return;
    ocupado.current = true;
    setSalvando(true);
    setErroSalvar("");
    const geracao = getGeneration();
    try {
      const resultado = await liquidarConta(request, id, {
        dataPagamento: previa.dataPagamento,
        contaBancariaId: bancoId,
        formaRecebimentoId: formaId,
        valorTotalEsperado: previa.valorTotal,
      });
      if (!montado.current || geracao !== getGeneration()) return;
      toast.add({
        type: "success",
        title: tipo === "PAGAR" ? "Conta paga." : "Conta recebida.",
        description: `Valor liquidado: ${formatarValor(resultado.liquidacao.valorTotal)}`,
      });
      aoConcluir();
    } catch (erro: unknown) {
      if (!montado.current || geracao !== getGeneration()) return;
      setErroSalvar(mensagem(erro));
      if (erro instanceof ApiError && erro.status === 409) {
        setDataPagamento(previa.dataPagamento);
        void previaQuery.refetch();
      }
    } finally {
      ocupado.current = false;
      if (montado.current && geracao === getGeneration()) setSalvando(false);
    }
  }, [
    podeConfirmar,
    previa,
    opcoes,
    bancoId,
    formaId,
    request,
    getGeneration,
    id,
    tipo,
    aoConcluir,
    previaQuery,
  ]);

  return {
    titulo: tipo === "PAGAR" ? "Pagar conta" : "Receber conta",
    labelData:
      tipo === "PAGAR" ? "Data do pagamento *" : "Data do recebimento *",
    labelBanco:
      tipo === "PAGAR"
        ? "Conta bancária de origem *"
        : "Conta bancária de destino *",
    labelForma:
      tipo === "PAGAR" ? "Forma de pagamento *" : "Forma de recebimento *",
    labelTotal: tipo === "PAGAR" ? "Total a pagar" : "Total a receber",
    labelConfirmar:
      tipo === "PAGAR" ? "Confirmar pagamento" : "Confirmar recebimento",
    identificacao,
    resumo,
    valorTotal: previa ? formatarValor(previa.valorTotal) : "—",
    vencimento: identificacao
      ? formatarData(identificacao.conta.dataVencimento)
      : "—",
    dataPagamento: dataPagamento ?? previa?.dataPagamento ?? "",
    dataMinima: identificacao?.conta.dataEmissao,
    dataMaxima: identificacao?.dataAtual,
    carregandoPrevia: previaQuery.isPending,
    erroPrevia: erroPreviaBruto ? mensagem(erroPreviaBruto) : undefined,
    bloqueada,
    carregandoOpcoes: !opcoes && !erroOpcoesBruto,
    erroOpcoes: erroOpcoesBruto ? mensagem(erroOpcoesBruto) : undefined,
    opcoes,
    semBancos,
    semFormas,
    bancoId,
    formaId,
    erros,
    salvando,
    erroSalvar,
    podeConfirmar,
    alterarData,
    alterarBanco,
    alterarForma,
    tentarPrevia,
    tentarOpcoes,
    voltar,
    confirmar,
  };
};
