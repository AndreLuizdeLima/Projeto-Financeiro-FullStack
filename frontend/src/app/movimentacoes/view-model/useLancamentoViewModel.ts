import { useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import { useAuth } from "@/auth/useAuth";
import { toast } from "@/components/ui/toast";
import { mascaraValor } from "@/lib/mascara-valor";
import {
  carregarBancos,
  carregarPlanos,
  tipos,
  type PlanoOpcao,
  type TipoMovimento,
} from "../model/movimentacoes";
import type { ContaBancaria } from "@/app/contas-bancarias/model/contas-bancarias";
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
  const [tentativa, setTentativa] = useState(0);
  const [carga, setCarga] = useState<{
    tentativa: number;
    bancos?: ContaBancaria[];
    planos?: PlanoOpcao[];
    erro?: string;
  }>();
  const bloqueio = useRef(false);
  const montado = useRef(false);
  useEffect(() => {
    montado.current = true;
    const controller = new AbortController();
    const geracao = getGeneration();
    Promise.all([
      carregarBancos(request, controller.signal),
      tipo === "TRANSFERENCIA"
        ? Promise.resolve<PlanoOpcao[]>([])
        : carregarPlanos(request, controller.signal),
    ])
      .then(([bancos, planos]) => {
        if (!controller.signal.aborted && geracao === getGeneration())
          setCarga({ tentativa, bancos, planos });
      })
      .catch((erro: unknown) => {
        if (!controller.signal.aborted && geracao === getGeneration())
          setCarga({
            tentativa,
            erro:
              erro instanceof Error
                ? erro.message
                : "Não foi possível carregar as contas bancárias e os planos de contas.",
          });
      });
    return () => {
      montado.current = false;
      controller.abort();
    };
  }, [request, getGeneration, tentativa, tipo]);
  const atual = carga?.tentativa === tentativa ? carga : undefined;
  const bancos = atual?.bancos ?? [];
  const planos = atual?.planos ?? [];
  const exigePlano = tipo !== "TRANSFERENCIA";
  const semContas =
    !!atual?.bancos &&
    bancos.filter((b) => b.isActive).length <
      (tipo === "TRANSFERENCIA" ? 2 : 1);
  const semPlanos = !!atual?.planos && exigePlano && planos.length === 0;
  const enviar = async () => {
    if (bloqueio.current || !atual?.bancos || semContas || semPlanos) return;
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
    carregando: !atual,
    erroCarga: atual?.erro,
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
    tentarNovamente: () => setTentativa((t) => t + 1),
    enviar,
  };
};
