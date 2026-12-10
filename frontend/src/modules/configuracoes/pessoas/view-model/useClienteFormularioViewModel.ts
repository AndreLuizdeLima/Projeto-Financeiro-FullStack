import { useMemo } from "react";
import {
  useFormulario,
  obrigatorio,
  type Erros,
} from "@/core/cadastros/view-model/useFormulario";
import type { FormularioProps } from "@/core/cadastros/model/cadastro";
import { useCentros, usePlanos } from "@/modules/financeiro/queries/lookups";
import {
  documentoValido,
  formatarDocumento,
  formatarTelefone,
  somenteDigitos,
} from "@/lib/documento";
import {
  atendePapel,
  type Cliente,
  type CriarCliente,
  type AtualizarCliente,
  type TipoCliente,
} from "../model/clientes";

type Valores = {
  tipo: TipoCliente | null;
  documento: string;
  razaoSocial: string;
  nomeFantasia: string;
  email: string;
  telefone: string;
  chavePix: string;
  banco: string;
  agencia: string;
  contaBancaria: string;
  planoReceberPadraoId: number | null;
  planoPagarPadraoId: number | null;
  centroDeCustoPadraoId: number | null;
  prazoPadraoDias: string;
};
export type Props = FormularioProps<Cliente, CriarCliente, AtualizarCliente>;
export type Opcao = { id: number; label: string; isActive: boolean };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const texto = (valor: string) => valor.trim() || null;
const limite = (valor: string, max: number) =>
  valor.trim().length > max ? `Use até ${max} caracteres.` : undefined;

/** Inclui a opção já salva, mesmo inativa, para o cadastro não perdê-la ao abrir. */
const comAtual = (opcoes: Opcao[], todas: Opcao[], id: number | null) => {
  if (id === null || opcoes.some((o) => o.id === id)) return opcoes;
  const atual = todas.find((o) => o.id === id);
  return atual
    ? [{ ...atual, label: `${atual.label} (inativo)` }, ...opcoes]
    : opcoes;
};

export const useClienteFormularioViewModel = ({
  registro,
  modo,
  salvar,
}: Props) => {
  const planosQuery = usePlanos();
  const centrosQuery = useCentros();
  const form = useFormulario<Valores>(
    {
      tipo: registro?.tipo ?? null,
      documento: formatarDocumento(registro?.documento ?? ""),
      razaoSocial: registro?.razaoSocial ?? "",
      nomeFantasia: registro?.nomeFantasia ?? "",
      email: registro?.email ?? "",
      telefone: formatarTelefone(registro?.telefone ?? ""),
      chavePix: registro?.chavePix ?? "",
      banco: registro?.banco ?? "",
      agencia: registro?.agencia ?? "",
      contaBancaria: registro?.contaBancaria ?? "",
      planoReceberPadraoId: registro?.planoReceberPadraoId ?? null,
      planoPagarPadraoId: registro?.planoPagarPadraoId ?? null,
      centroDeCustoPadraoId: registro?.centroDeCustoPadraoId ?? null,
      prazoPadraoDias:
        registro?.prazoPadraoDias == null
          ? ""
          : String(registro.prazoPadraoDias),
    },
    (v) => {
      const erros: Erros<Valores> = {};
      const documento = somenteDigitos(v.documento);
      if (!documento) erros.documento = "Preencha este campo.";
      else if (
        ![11, 14].includes(documento.length) ||
        !documentoValido(documento)
      )
        erros.documento = "Informe um CPF ou CNPJ válido.";
      const razao = obrigatorio(v.razaoSocial, 100);
      if (razao) erros.razaoSocial = razao;
      const fantasia = limite(v.nomeFantasia, 100);
      if (fantasia) erros.nomeFantasia = fantasia;
      if (v.email.trim() && !EMAIL.test(v.email.trim()))
        erros.email = "Informe um e-mail válido.";
      else if (limite(v.email, 255)) erros.email = limite(v.email, 255);
      const telefone = somenteDigitos(v.telefone);
      if (telefone && (telefone.length < 10 || telefone.length > 11))
        erros.telefone = "Informe o telefone com DDD.";
      for (const [campo, max] of [
        ["chavePix", 77],
        ["banco", 100],
        ["agencia", 10],
        ["contaBancaria", 20],
      ] as const) {
        const erro = limite(v[campo], max);
        if (erro) erros[campo] = erro;
      }
      const prazo = v.prazoPadraoDias.trim();
      if (prazo && (!/^\d{1,3}$/.test(prazo) || Number(prazo) > 365))
        erros.prazoPadraoDias = "Informe de 0 a 365 dias.";
      return erros;
    },
  );

  const recebe = atendePapel(form.valores.tipo, "CLIENTE");
  const paga = atendePapel(form.valores.tipo, "FORNECEDOR");

  const opcoes = useMemo(() => {
    const planos: Opcao[] = (planosQuery.data ?? [])
      .filter((p) => p.natureza === "ANALITICA")
      .map((p) => ({
        id: p.id,
        label: `${p.codigo} · ${p.nome}`,
        isActive: p.isActive,
      }))
      .sort((a, b) =>
        a.label.localeCompare(b.label, "pt-BR", { numeric: true }),
      );
    const centros: Opcao[] = (centrosQuery.data ?? []).map((c) => ({
      id: c.id,
      label: c.nome,
      isActive: c.isActive,
    }));
    const ativos = (lista: Opcao[]) => lista.filter((o) => o.isActive);
    return {
      planosReceber: comAtual(
        ativos(planos),
        planos,
        registro?.planoReceberPadraoId ?? null,
      ),
      planosPagar: comAtual(
        ativos(planos),
        planos,
        registro?.planoPagarPadraoId ?? null,
      ),
      centros: comAtual(
        ativos(centros),
        centros,
        registro?.centroDeCustoPadraoId ?? null,
      ),
    };
  }, [planosQuery.data, centrosQuery.data, registro]);

  const enviar = async () => {
    if (modo === "consultar" || !form.validarFormulario()) return false;
    const v = form.valores;
    const payload: CriarCliente = {
      tipo: v.tipo,
      documento: somenteDigitos(v.documento),
      razaoSocial: v.razaoSocial.trim(),
      nomeFantasia: v.nomeFantasia.trim(),
      email: texto(v.email),
      telefone: somenteDigitos(v.telefone) || null,
      chavePix: texto(v.chavePix),
      banco: texto(v.banco),
      agencia: texto(v.agencia),
      contaBancaria: texto(v.contaBancaria),
      planoReceberPadraoId: v.planoReceberPadraoId,
      planoPagarPadraoId: v.planoPagarPadraoId,
      centroDeCustoPadraoId: v.centroDeCustoPadraoId,
      prazoPadraoDias: v.prazoPadraoDias.trim()
        ? Number(v.prazoPadraoDias)
        : null,
    };
    if (modo === "criar") return salvar(payload);
    const alteracoes = Object.fromEntries(
      Object.entries(payload).filter(([campo, valor]) =>
        registro?.[campo as keyof CriarCliente] !== valor,
      ),
    );
    return salvar({ ...alteracoes, isActive: registro!.isActive });
  };

  return {
    ...form,
    enviar,
    recebe,
    paga,
    opcoes,
    carregandoOpcoes: planosQuery.isPending || centrosQuery.isPending,
    alterarDocumento: (valor: string) =>
      form.alterar("documento", formatarDocumento(valor)),
    alterarTelefone: (valor: string) =>
      form.alterar("telefone", formatarTelefone(valor)),
    somenteLeitura: modo === "consultar",
  };
};
