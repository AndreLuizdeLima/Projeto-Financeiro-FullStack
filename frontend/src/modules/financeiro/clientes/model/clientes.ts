import {
  criarCadastroApi,
  type Registro,
} from "@/modules/financeiro/cadastros/model/cadastro";

export const TIPOS_CLIENTE = {
  CLIENTE: "Cliente",
  FORNECEDOR: "Fornecedor",
  AMBOS: "Cliente e fornecedor",
} as const;
export type TipoCliente = keyof typeof TIPOS_CLIENTE;

export interface CriarCliente {
  tipo: TipoCliente;
  documento: string;
  razaoSocial: string;
  nomeFantasia: string;
  email: string | null;
  telefone: string | null;
  chavePix: string | null;
  banco: string | null;
  agencia: string | null;
  contaBancaria: string | null;
  planoReceberPadraoId: number | null;
  planoPagarPadraoId: number | null;
  centroDeCustoPadraoId: number | null;
  prazoPadraoDias: number | null;
}
export type AtualizarCliente = Partial<CriarCliente> & { isActive: boolean };
export type Cliente = Registro & CriarCliente;
export const api = criarCadastroApi<Cliente, CriarCliente, AtualizarCliente>(
  "/cliente",
);

/** Contas a receber pedem um cliente; contas a pagar, um fornecedor. */
export const atendePapel = (
  tipo: TipoCliente,
  papel: "CLIENTE" | "FORNECEDOR",
) => tipo === "AMBOS" || tipo === papel;
