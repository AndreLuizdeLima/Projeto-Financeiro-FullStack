import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { useAuth } from "@/auth/useAuth";
import { toast } from "@/components/ui/toast";
import { mensagemDeErro } from "@/lib/erros";
import { useBancos, usePlanos } from "@/modules/financeiro/queries/lookups";
import { mascaraValor } from "@/lib/mascara-valor";
import { opcoesPlano, tipos, type TipoMovimento } from "../model/movimentacoes";
import {
  criarLancamento,
  validarLancamento,
  valoresIniciais,
  type ValoresLancamento,
  type ErrosLancamento,
} from "../model/lancamento";

export type LancamentoProps = {
  tipo: TipoMovimento;
  focoRetorno: HTMLElement;
  fechar: () => void;
  aoSalvar: () => void;
};
export const useLancamentoViewModel = ({
  tipo,
  fechar,
  aoSalvar,
}: LancamentoProps) => {
  const { request, getGeneration } = useAuth();
  const [valores, setValores] = useState(valoresIniciais);
  const [erros, setErros] = useState<ErrosLancamento>({});
  const [erroSalvar, setErroSalvar] = useState("");
  const [salvando, setSalvando] = useState(false);
  const bloqueio = useRef(false);
  const montado = useRef(false);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);
  const exigePlano = tipo !== "TRANSFERENCIA";
  const bancosQuery = useBancos();
  const planosQuery = usePlanos();
  const bancos = useMemo(() => bancosQuery.data ?? [], [bancosQuery.data]);
  const planos = useMemo(
    () => (exigePlano ? opcoesPlano(planosQuery.data ?? []) : []),
    [exigePlano, planosQuery.data],
  );
  const carregando =
    bancosQuery.isPending || (exigePlano && planosQuery.isPending);
  const erroQuery = bancosQuery.isError
    ? bancosQuery.error
    : exigePlano && planosQuery.isError
      ? planosQuery.error
      : null;
  const erroCarga = erroQuery
    ? mensagemDeErro(
        erroQuery,
        "Não foi possível carregar as contas bancárias e os planos de contas.",
      )
    : undefined;
  const pronto = !carregando && !erroCarga;
  const semContas =
    pronto &&
    bancos.filter((b) => b.isActive).length <
      (tipo === "TRANSFERENCIA" ? 2 : 1);
  const semPlanos = pronto && exigePlano && planos.length === 0;
  const enviar = async () => {
    if (bloqueio.current || !pronto || semContas || semPlanos) return;
    const validacao = validarLancamento(
      valores,
      bancos,
      dayjs().format("YYYY-MM-DD"),
      tipo,
      planos,
    );
    setErros(validacao);
    setErroSalvar("");
    if (Object.keys(validacao).length) return;
    bloqueio.current = true;
    setSalvando(true);
    const geracao = getGeneration();
    try {
      await criarLancamento(request, valores, tipo);
      if (!montado.current || geracao !== getGeneration()) return;
      toast.add({ type: "success", title: `${tipos[tipo]} lançada.` });
      aoSalvar();
    } catch (erro: unknown) {
      if (montado.current && geracao === getGeneration())
        setErroSalvar(
          erro instanceof Error
            ? erro.message
            : "Não foi possível lançar a movimentação.",
        );
    } finally {
      bloqueio.current = false;
      if (montado.current && geracao === getGeneration()) setSalvando(false);
    }
  };
  return {
    titulo: `Lançar ${tipos[tipo].toLowerCase()}`,
    exibirOrigem: tipo !== "ENTRADA",
    exibirDestino: tipo !== "SAIDA",
    exibirPlano: exigePlano,
    mensagemSemContas: semContas
      ? tipo === "TRANSFERENCIA"
        ? "Cadastre pelo menos duas contas bancárias ativas para lançar uma transferência."
        : "Cadastre uma conta bancária ativa para lançar uma movimentação."
      : "Cadastre um plano de contas analítico ativo para lançar uma movimentação.",
    valores,
    erros,
    erroSalvar,
    salvando,
    semContas: semContas || semPlanos,
    carregando,
    erroCarga,
    hoje: dayjs().format("YYYY-MM-DD"),
    opcoes: bancos
      .filter((b) => b.isActive)
      .map((b) => ({ id: b.id, label: b.nome, isActive: b.isActive })),
    opcoesPlano: planos,
    alterar: <K extends keyof ValoresLancamento>(
      campo: K,
      valor: ValoresLancamento[K],
    ) => {
      if (!bloqueio.current)
        setValores((v) => ({
          ...v,
          [campo]: campo === "valor" ? mascaraValor(String(valor)) : valor,
        }));
    },
    fechar: () => {
      if (!bloqueio.current) fechar();
    },
    tentarNovamente: () => {
      void bancosQuery.refetch();
      void planosQuery.refetch();
    },
    enviar,
  };
};
