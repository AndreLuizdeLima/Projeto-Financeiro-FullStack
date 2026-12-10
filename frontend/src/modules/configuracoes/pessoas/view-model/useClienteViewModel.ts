import { useCadastro } from "@/core/cadastros/view-model/useCadastro";
import { api } from "../model/clientes";
export const useClienteViewModel = () =>
  useCadastro(api, {
    nome: (item) => item.nomeFantasia || item.razaoSocial,
    podeEditar: () => true,
    reativacao: () => ({ isActive: true }),
  });
