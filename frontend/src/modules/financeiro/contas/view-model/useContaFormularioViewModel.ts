import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { mascaraValor } from "@/lib/mascara-valor";
import { ApiError } from "@/lib/http";
import { mensagemDeErro } from "@/lib/erros";
import { RECURSOS } from "@/lib/query-keys";
import { useCentros, useClientes, usePlanos } from "@/modules/financeiro/queries/lookups";
import { toast } from "@/components/ui/toast";
import {
  montarReferenciasConta,
  consultarConta,
  salvarConta,
  valoresIniciaisConta,
  validarConta,
  payloadConta,
  opcoesContaAtual,
  padroesDoCliente,
  type ErrosConta,
  type ValoresConta,
} from "../model/conta-formulario";
import type { TipoConta } from "../model/contas";

export type ContaFormularioProps = {
  tipo: TipoConta;
  focoRetorno?: HTMLElement;
  id?: number;
  fechar: () => void;
  aoSalvar: (criacao: boolean) => void;
};
const mensagem = (erro: unknown) => mensagemDeErro(erro);

export const useContaFormularioViewModel = ({
  tipo,
  id,
  fechar,
  aoSalvar,
}: ContaFormularioProps) => {
  const { request, getGeneration } = useAuth();
  const [valores, setValores] = useState<ValoresConta>(valoresIniciaisConta);
  const [encargosAtivos, setEncargosAtivos] = useState(false);
  const [erros, setErros] = useState<ErrosConta>({});
  const [erroSalvar, setErroSalvar] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [bloqueada, setBloqueada] = useState(false);
  const bloqueio = useRef(false);
  const montado = useRef(false);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const clientesQuery = useClientes();
  const planosQuery = usePlanos();
  const centrosQuery = useCentros();
  // Detalhe sempre fresco: a edição não pode partir de dado em cache.
  const contaQuery = useQuery({
    queryKey: [RECURSOS.contas, "id", id],
    queryFn: ({ signal }) => consultarConta(request, id!, signal),
    enabled: id !== undefined,
    staleTime: 0,
    gcTime: 0,
  });
  const conta = contaQuery.data;
  const consultas = [clientesQuery, planosQuery, centrosQuery, contaQuery];
  const erroQuery = consultas.find((q) => q.isError)?.error;
  const pronto =
    !!clientesQuery.data &&
    !!planosQuery.data &&
    !!centrosQuery.data &&
    (id === undefined || !!conta);
  const referencias = useMemo(
    () =>
      pronto
        ? opcoesContaAtual(
            montarReferenciasConta(
              {
                clientes: clientesQuery.data!,
                planos: planosQuery.data!,
                centros: centrosQuery.data!,
              },
              tipo,
            ),
            conta,
          )
        : undefined,
    [
      pronto,
      clientesQuery.data,
      planosQuery.data,
      centrosQuery.data,
      conta,
      tipo,
    ],
  );

  // Padrões do cadastro só valem na criação e não sobrescrevem o que o usuário
  // já escolheu: guardamos quais campos ele alterou à mão.
  const [tocados, setTocados] = useState<ReadonlySet<keyof ValoresConta>>(
    () => new Set(),
  );
  const [padroesAplicados, setPadroesAplicados] = useState(false);
  const padroesLivres = (
    clienteId: number | null,
    dataEmissao: string,
    jaTocados: ReadonlySet<keyof ValoresConta>,
  ): Partial<ValoresConta> => {
    if (id !== undefined) return {};
    const cliente = clientesQuery.data?.find((c) => c.id === clienteId);
    return Object.fromEntries(
      Object.entries(padroesDoCliente(cliente, tipo, dataEmissao)).filter(
        ([campo]) => !jaTocados.has(campo as keyof ValoresConta),
      ),
    );
  };

  // Preenche o formulário uma única vez por conta, quando os dados chegam;
  // recargas em segundo plano não sobrescrevem o que o usuário digitou.
  const chaveInicial = `${id ?? "nova"}-${tipo}`;
  const [inicializado, setInicializado] = useState<string>();
  if (pronto && inicializado !== chaveInicial) {
    setInicializado(chaveInicial);
    setTocados(new Set());
    setPadroesAplicados(false);
    setValores(valoresIniciaisConta(conta));
    setEncargosAtivos(
      !!conta &&
        (Number(conta.taxaJurosDiaria) > 0 || Number(conta.taxaMulta) > 0),
    );
    setBloqueada(
      !!conta && (conta.situacao !== "ABERTA" || conta.tipo !== tipo),
    );
  }
  const carregando = !pronto || inicializado !== chaveInicial;
  const erroCarga = erroQuery ? mensagem(erroQuery) : undefined;
  const semCliente =
    !!referencias &&
    !referencias.clientes.some((c) => c.isActive || c.id === conta?.clienteId);
  const semPlano =
    !!referencias &&
    !referencias.planos.some(
      (p) => p.isActive || p.id === conta?.planoDeContaId,
    );
  const indisponivel = bloqueada || semCliente || semPlano;
  const enviar = async () => {
    if (bloqueio.current || carregando || !referencias || indisponivel) return;
    const resultado = validarConta(valores, referencias, conta);
    setErros(resultado);
    if (Object.keys(resultado).length) return;
    const payload = payloadConta(valores, tipo, conta);
    if (id !== undefined && !Object.keys(payload).length) {
      fechar();
      return;
    }
    bloqueio.current = true;
    setSalvando(true);
    setErroSalvar("");
    const geracao = getGeneration();
    try {
      await salvarConta(request, payload, id);
      if (!montado.current || geracao !== getGeneration()) return;
      toast.add({
        type: "success",
        title: id === undefined ? "Conta criada." : "Conta atualizada.",
        description: "A listagem foi atualizada.",
      });
      aoSalvar(id === undefined);
    } catch (erro: unknown) {
      if (!montado.current || geracao !== getGeneration()) return;
      setErroSalvar(mensagem(erro));
      if (id !== undefined && erro instanceof ApiError && erro.status === 409)
        setBloqueada(true);
    } finally {
      bloqueio.current = false;
      if (montado.current && geracao === getGeneration()) setSalvando(false);
    }
  };

  const alterarEncargos = useCallback(
    (ativo: boolean) => {
      if (salvando || bloqueada) return;
      setEncargosAtivos(ativo);
      if (!ativo) {
        setValores((atual) => ({
          ...atual,
          taxaJurosDiaria: "0",
          taxaMulta: "0",
        }));
        setErros((atual) => ({
          ...atual,
          taxaJurosDiaria: undefined,
          taxaMulta: undefined,
        }));
      }
      setErroSalvar("");
    },
    [salvando, bloqueada],
  );

  const alterarValor = useCallback((texto: string) => {
    const formatado = mascaraValor(texto).replace(/^R\$\s*/, "");
    setValores((atual) => ({ ...atual, valorOriginal: formatado }));
    setErros((atual) => ({ ...atual, valorOriginal: undefined }));
    setErroSalvar("");
  }, []);

  const alterar = <K extends keyof ValoresConta>(
    campo: K,
    valor: ValoresConta[K],
  ) => {
    if (
      (campo === "taxaJurosDiaria" || campo === "taxaMulta") &&
      typeof valor === "string" &&
      !/^\d{0,3}(?:,\d{0,3})?$/.test(valor)
    )
      return;
    const manuais =
      campo === "planoDeContaId" ||
      campo === "centroDeCustoId" ||
      campo === "dataVencimento"
        ? new Set([...tocados, campo])
        : tocados;
    if (manuais !== tocados) setTocados(manuais);
    const novo = { ...valores, [campo]: valor };
    // Ao trocar o cadastro ou a emissão, aplica os padrões nos campos livres;
    // com prazo padrão, o vencimento acompanha a emissão até ser editado.
    const padroes =
      campo === "clienteId" || campo === "dataEmissao"
        ? padroesLivres(novo.clienteId, novo.dataEmissao, manuais)
        : {};
    setValores({ ...novo, ...padroes });
    if (campo === "clienteId")
      setPadroesAplicados(Object.keys(padroes).length > 0);
    setErros((atual) => ({
      ...atual,
      [campo]: undefined,
      ...Object.fromEntries(Object.keys(padroes).map((k) => [k, undefined])),
    }));
    setErroSalvar("");
  };

  return {
    valores,
    encargosAtivos,
    alterarEncargos,
    valorTexto: mascaraValor(valores.valorOriginal),
    alterarValor,
    erros,
    carregando,
    salvando,
    erroSalvar,
    erroCarga,
    referencias,
    bloqueada,
    semCliente,
    semPlano,
    padroesAplicados,
    rotuloCliente: tipo === "PAGAR" ? "Fornecedor *" : "Cliente *",
    podeSalvar: !carregando && !!referencias && !indisponivel && !salvando,
    titulo:
      id === undefined
        ? `Adicionar conta a ${tipo === "PAGAR" ? "pagar" : "receber"}`
        : `Editar conta #${id}`,
    tentarNovamente: () => {
      consultas.filter((q) => q.isError).forEach((q) => void q.refetch());
    },
    alterar,
    enviar,
    fechar: () => {
      if (bloqueio.current) return;
      fechar();
    },
  };
};
export type ContaFormularioViewModel = ReturnType<
  typeof useContaFormularioViewModel
>;
