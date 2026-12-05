import { useState } from "react";
import type { PlanoDeContasVM } from "./usePlanoDeContasViewModel";
import type {
  TipoPlano,
  CriarPlano,
  EditarPlano,
} from "../model/plano-de-contas";

const TIPO_POR_RAIZ: Record<string, TipoPlano> = {
  "1": "ATIVO",
  "2": "PASSIVO",
  "3": "RECEITA",
  "4": "DESPESA",
};
const tipoDaRaiz = (codigo: string) =>
  TIPO_POR_RAIZ[codigo.split(".")[0]] ?? "ATIVO";

export function usePlanoFormularioViewModel(vm: PlanoDeContasVM) {
  const modal = vm.modal!;
  const conta = modal.conta;
  const paiInicial = vm.pais.find((p) => p.conta.id === modal.paiId);
  const [nome, setNome] = useState(conta?.nome ?? "");
  // O tipo é herdado da raiz da hierarquia e não pode ser escolhido.
  const [tipo, setTipo] = useState<TipoPlano>(
    conta?.tipo ?? (paiInicial ? tipoDaRaiz(paiInicial.conta.codigo) : "ATIVO"),
  );
  const [paiId, setPaiId] = useState<number | null>(modal.paiId ?? null);
  const [erros, setErros] = useState<{ nome?: string; pai?: string }>({});
  const alterarPai = (id: number | null) => {
    setPaiId(id);
    const pai = vm.pais.find((p) => p.conta.id === id);
    if (pai) setTipo(tipoDaRaiz(pai.conta.codigo));
  };
  const criar = modal.modo === "criar",
    leitura = modal.modo === "consultar";
  const alterado = criar || nome.trim() !== conta?.nome;
  const enviar = async () => {
    if (vm.ocupado || leitura) return;
    const novos = {
      nome: nome.trim() ? undefined : "Informe o nome da conta.",
      pai:
        criar && !vm.pais.some((p) => p.conta.id === paiId)
          ? "Selecione uma conta pai válida abaixo do nível 10."
          : undefined,
    };
    setErros(novos);
    if (novos.nome || novos.pai || !alterado) return;
    const payload: CriarPlano | EditarPlano = criar
      ? { nome: nome.trim(), tipo, natureza: "ANALITICA", contaPaiId: paiId! }
      : {
          ...(nome.trim() !== conta!.nome ? { nome: nome.trim() } : {}),
        };
    await vm.salvar(payload);
  };
  return {
    nome,
    setNome,
    tipo,
    paiId,
    alterarPai,
    erros,
    criar,
    leitura,
    alterado,
    enviar,
  };
}
