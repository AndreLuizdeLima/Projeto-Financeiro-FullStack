import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/auth/useAuth";
import { chaves, RECURSOS } from "@/lib/query-keys";
import { todasPaginas } from "@/lib/paginacao";
import type { ContaBancaria } from "@/modules/financeiro/contas-bancarias/model/contas-bancarias";
import type { Plano } from "@/modules/financeiro/plano-de-contas/model/plano-de-contas";
import type { Cliente } from "@/modules/configuracoes/pessoas/model/clientes";

export type { Cliente };
export type Centro = { id: number; nome: string; isActive: boolean };
export type Forma = { id: number; nome: string; isActive: boolean };

const useLookup = <T>(recurso: string) => {
  const { request } = useAuth();
  return useQuery({
    queryKey: chaves.lookup(recurso),
    queryFn: ({ signal }) => todasPaginas<T>(request, `/${recurso}`, signal),
  });
};

export const useBancos = () => useLookup<ContaBancaria>(RECURSOS.contaBancaria);
export const useClientes = () => useLookup<Cliente>(RECURSOS.pessoas);
export const usePlanos = () => useLookup<Plano>(RECURSOS.planoDeContas);
export const useCentros = () => useLookup<Centro>(RECURSOS.centroDeCusto);
export const useFormas = () => useLookup<Forma>(RECURSOS.formaRecebimento);
