import { useId, type ReactNode } from "react";
import { Campo } from "@/core/cadastros/view/Campo";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SeletorPesquisavel } from "@/components/ui/seletor-pesquisavel";
import { tipoPessoa } from "@/lib/documento";
import { TIPOS_CLIENTE, type TipoCliente } from "../model/clientes";
import {
  useClienteFormularioViewModel,
  type Props,
} from "../view-model/useClienteFormularioViewModel";

const PAPEIS = { SEM_PAPEL: "Sem habilitação financeira", ...TIPOS_CLIENTE };

const Secao = ({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao?: string;
  children: ReactNode;
}) => (
  <fieldset className="flex min-w-0 flex-col gap-4 border-t pt-4 first:border-t-0 first:pt-0">
    <legend className="contents">
      <span className="font-semibold">{titulo}</span>
    </legend>
    {descricao && (
      <p className="-mt-2 text-xs text-muted-foreground">{descricao}</p>
    )}
    {children}
  </fieldset>
);

export const ClienteFormulario = (props: Props) => {
  const vm = useClienteFormularioViewModel(props);
  const tipoId = useId();
  const bloqueado = vm.somenteLeitura || props.ocupado;
  const documento = vm.valores.documento.replace(/\D/g, "");

  return (
    <form
      id={props.formularioId}
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!props.ocupado) void vm.enviar();
      }}
    >
      <Secao titulo="Identificação">
        <Campo
          label={
            documento.length !== 11 && documento.length !== 14
              ? "CPF ou CNPJ *"
              : `${tipoPessoa(documento)} *`
          }
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={vm.valores.documento}
          onChange={(event) => vm.alterarDocumento(event.target.value)}
          erro={vm.erros.documento}
          readOnly={vm.somenteLeitura}
          disabled={props.ocupado}
        />
        <Campo
          label={
            documento.length === 11 ? "Nome completo *"
              : documento.length === 14 ? "Razão social *" : "Nome completo ou razão social *"
          }
          type="text"
          value={vm.valores.razaoSocial}
          onChange={(event) => vm.alterar("razaoSocial", event.target.value)}
          erro={vm.erros.razaoSocial}
          readOnly={vm.somenteLeitura}
          disabled={props.ocupado}
          maxLength={100}
        />
        <Campo
          label={
            documento.length === 11 ? "Nome pelo qual é conhecido" : "Nome fantasia"
          }
          type="text"
          value={vm.valores.nomeFantasia}
          onChange={(event) => vm.alterar("nomeFantasia", event.target.value)}
          erro={vm.erros.nomeFantasia}
          readOnly={vm.somenteLeitura}
          disabled={props.ocupado}
          maxLength={100}
        />
      </Secao>

      <Secao titulo="Contato">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo
            label="E-mail"
            type="email"
            autoComplete="off"
            value={vm.valores.email}
            onChange={(event) => vm.alterar("email", event.target.value)}
            erro={vm.erros.email}
            readOnly={vm.somenteLeitura}
            disabled={props.ocupado}
            maxLength={255}
          />
          <Campo
            label="Telefone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={vm.valores.telefone}
            onChange={(event) => vm.alterarTelefone(event.target.value)}
            erro={vm.erros.telefone}
            readOnly={vm.somenteLeitura}
            disabled={props.ocupado}
          />
        </div>
      </Secao>

      <Secao titulo="Financeiro">
        <div className="flex flex-col gap-2">
          <Label htmlFor={tipoId}>Papel financeiro</Label>
          <Select
            items={PAPEIS}
            value={vm.valores.tipo ?? "SEM_PAPEL"}
            disabled={bloqueado}
            onValueChange={(valor) => {
              if (valor === "SEM_PAPEL") vm.alterar("tipo", null);
              else if (valor && valor in TIPOS_CLIENTE)
                vm.alterar("tipo", valor as TipoCliente);
            }}
          >
            <SelectTrigger id={tipoId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PAPEIS).map(([valor, texto]) => (
                <SelectItem key={valor} value={valor}>
                  {texto}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">
            Clientes aparecem nas contas a receber; fornecedores, nas contas a
            pagar.
          </span>
        </div>
      </Secao>

      {(vm.paga || vm.valores.chavePix || vm.valores.banco || vm.valores.agencia || vm.valores.contaBancaria) && (
        <Secao
          titulo="Dados de pagamento"
        >
          <Campo
            label="Chave PIX"
            type="text"
            autoComplete="off"
            value={vm.valores.chavePix}
            onChange={(event) => vm.alterar("chavePix", event.target.value)}
            erro={vm.erros.chavePix}
            readOnly={vm.somenteLeitura}
            disabled={props.ocupado}
            maxLength={77}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr_1fr]">
            <Campo
              label="Banco"
              type="text"
              placeholder="Ex.: 341 · Itaú"
              value={vm.valores.banco}
              onChange={(event) => vm.alterar("banco", event.target.value)}
              erro={vm.erros.banco}
              readOnly={vm.somenteLeitura}
              disabled={props.ocupado}
              maxLength={100}
            />
            <Campo
              label="Agência"
              type="text"
              value={vm.valores.agencia}
              onChange={(event) => vm.alterar("agencia", event.target.value)}
              erro={vm.erros.agencia}
              readOnly={vm.somenteLeitura}
              disabled={props.ocupado}
              maxLength={10}
            />
            <Campo
              label="Conta"
              type="text"
              value={vm.valores.contaBancaria}
              onChange={(event) =>
                vm.alterar("contaBancaria", event.target.value)
              }
              erro={vm.erros.contaBancaria}
              readOnly={vm.somenteLeitura}
              disabled={props.ocupado}
              maxLength={20}
            />
          </div>
        </Secao>
      )}

      <Secao
        titulo="Padrões de lançamento"
        descricao="Preenchidos automaticamente ao criar uma conta para este cadastro. Podem ser alterados na conta."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(vm.recebe || vm.valores.planoReceberPadraoId !== null) && (
            <SeletorPesquisavel
              label="Plano para contas a receber"
              value={vm.valores.planoReceberPadraoId}
              opcoes={vm.opcoes.planosReceber}
              opcional
              disabled={bloqueado || vm.carregandoOpcoes}
              onValueChange={(id) => vm.alterar("planoReceberPadraoId", id)}
            />
          )}
          {(vm.paga || vm.valores.planoPagarPadraoId !== null) && (
            <SeletorPesquisavel
              label="Plano para contas a pagar"
              value={vm.valores.planoPagarPadraoId}
              opcoes={vm.opcoes.planosPagar}
              opcional
              disabled={bloqueado || vm.carregandoOpcoes}
              onValueChange={(id) => vm.alterar("planoPagarPadraoId", id)}
            />
          )}
          <SeletorPesquisavel
            label="Centro de custo"
            value={vm.valores.centroDeCustoPadraoId}
            opcoes={vm.opcoes.centros}
            opcional
            disabled={bloqueado || vm.carregandoOpcoes}
            onValueChange={(id) => vm.alterar("centroDeCustoPadraoId", id)}
          />
          <Campo
            label="Prazo de vencimento (dias)"
            type="text"
            inputMode="numeric"
            placeholder="Ex.: 30"
            value={vm.valores.prazoPadraoDias}
            onChange={(event) =>
              vm.alterar(
                "prazoPadraoDias",
                event.target.value.replace(/\D/g, "").slice(0, 3),
              )
            }
            erro={vm.erros.prazoPadraoDias}
            readOnly={vm.somenteLeitura}
            disabled={props.ocupado}
          />
        </div>
      </Secao>
    </form>
  );
};
