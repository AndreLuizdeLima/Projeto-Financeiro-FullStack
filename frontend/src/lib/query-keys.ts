export const chaves = {
  perfil: ["me"] as const,
  lookup: (recurso: string) => [recurso, "todos"] as const,
  lista: (recurso: string, page: number) => [recurso, "lista", page] as const,
  detalhe: (recurso: string, id: number | undefined) =>
    [recurso, "id", id] as const,
};

export const RECURSOS = {
  pessoas: "pessoas",
  centroDeCusto: "centro-de-custo",
  formaRecebimento: "formas-recebimento",
  usuario: "users",
  contaBancaria: "conta-bancaria",
  planoDeContas: "plano-de-contas",
  contas: "contas",
  movimentacoes: "movimentacoes",
  dashboard: "dashboard",
} as const;
