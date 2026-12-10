import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/auth/useAuth";
import { readJson } from "@/lib/http";
import { documentoValido, formatarCnpj, formatarTelefone, somenteDigitos } from "@/lib/documento";
import { obrigatorio, useFormulario, type Erros } from "@/core/cadastros/view-model/useFormulario";

export const camposEmpresa = [
  ["razaoSocial", "Razão social", 150, true],
  ["nomeFantasia", "Nome fantasia", 150, false],
  ["cnpj", "CNPJ", 18, true],
  ["logradouro", "Logradouro", 150, true],
  ["numero", "Número", 20, true],
  ["complemento", "Complemento", 100, false],
  ["bairro", "Bairro", 100, true],
  ["municipio", "Município", 100, true],
  ["uf", "UF", 2, true],
  ["cep", "CEP", 9, true],
  ["email", "E-mail", 255, false],
  ["telefone", "Telefone", 16, false],
] as const;

type CampoEmpresa = (typeof camposEmpresa)[number][0];
type Valores = Record<CampoEmpresa, string>;
type Resposta = { empresa: Record<CampoEmpresa, string | null> | null };
const chave = ["empresa"] as const;

const mascaras: Partial<Record<CampoEmpresa, (valor: string) => string>> = {
  cnpj: formatarCnpj,
  telefone: formatarTelefone,
};

const formatarCampo = (campo: CampoEmpresa, valor: string) =>
  mascaras[campo]?.(valor) ?? valor;

export function useEmpresa() {
  const { request } = useAuth();
  return useQuery({
    queryKey: chave,
    queryFn: async ({ signal }) => readJson<Resposta>(await request("/empresa", { signal })),
  });
}

export function useEmpresaViewModel(empresa: Resposta["empresa"]) {
  const { request } = useAuth();
  const cache = useQueryClient();
  const inicial = Object.fromEntries(
    camposEmpresa.map(([campo]) => [campo, formatarCampo(campo, empresa?.[campo] ?? "")]),
  ) as Valores;
  const form = useFormulario(inicial, (valores) => {
    const erros: Erros<Valores> = {};
    for (const [campo, , max, exigido] of camposEmpresa) {
      const erro = exigido ? obrigatorio(valores[campo], max) : undefined;
      if (erro) erros[campo] = erro;
    }
    const cnpj = somenteDigitos(valores.cnpj);
    if (cnpj.length !== 14 || !documentoValido(cnpj)) erros.cnpj = "Informe um CNPJ válido.";
    if (somenteDigitos(valores.cep).length !== 8) erros.cep = "Informe um CEP com 8 dígitos.";
    return erros;
  });
  const mutation = useMutation({
    mutationFn: async (valores: Valores) => readJson<Resposta>(await request("/empresa", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...valores,
        cnpj: somenteDigitos(valores.cnpj),
        uf: valores.uf.trim().toUpperCase(),
        nomeFantasia: valores.nomeFantasia.trim() || null,
        complemento: valores.complemento.trim() || null,
        email: valores.email.trim() || null,
        telefone: somenteDigitos(valores.telefone) || null,
      }),
    })),
    onSuccess: (data) => {
      cache.setQueryData(chave, data);
      toast.add({ type: "success", title: "Empresa salva." });
    },
  });
  return {
    ...form,
    alterar: (campo: CampoEmpresa, valor: string) =>
      form.alterar(campo, formatarCampo(campo, valor)),
    ocupado: mutation.isPending,
    erro: mutation.error?.message,
    salvar: () => {
      if (!mutation.isPending && form.validarFormulario()) mutation.mutate(form.valores);
    },
  };
}
