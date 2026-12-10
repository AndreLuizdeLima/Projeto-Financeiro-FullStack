import {
  criarCadastroApi,
  type Registro,
} from "@/core/cadastros/model/cadastro";

export const TIPOS_CLIENTE = {
  CLIENTE: "Cliente",
  FORNECEDOR: "Fornecedor",
  AMBOS: "Cliente e fornecedor",
} as const;
export type TipoCliente = keyof typeof TIPOS_CLIENTE;

export interface CriarCliente {
  tipo: TipoCliente | null;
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
  "/pessoas",
);

/** Contas a receber pedem um cliente; contas a pagar, um fornecedor. */
export const atendePapel = (
  tipo: TipoCliente | null,
  papel: "CLIENTE" | "FORNECEDOR",
) => tipo === "AMBOS" || tipo === papel;
