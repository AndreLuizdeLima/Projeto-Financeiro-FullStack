import { Button } from "@/components/ui/button";
import { Campo } from "@/core/cadastros/view/Campo";
import { camposEmpresa, useEmpresa, useEmpresaViewModel } from "./useEmpresaViewModel";

type CampoEmpresa = (typeof camposEmpresa)[number][0];

const secoes: { titulo: string; larguras: Partial<Record<CampoEmpresa, string>> }[] = [
  {
    titulo: "Identificação",
    larguras: {
      razaoSocial: "md:col-span-7",
      nomeFantasia: "md:col-span-5",
      cnpj: "md:col-span-4",
    },
  },
  {
    titulo: "Endereço",
    larguras: {
      logradouro: "md:col-span-9",
      numero: "md:col-span-3",
      complemento: "md:col-span-6",
      bairro: "md:col-span-6",
      municipio: "md:col-span-6",
      uf: "md:col-span-2",
      cep: "md:col-span-4",
    },
  },
  {
    titulo: "Contato",
    larguras: {
      email: "md:col-span-8",
      telefone: "md:col-span-4",
    },
  },
];

function FormularioEmpresa({
  empresa,
}: {
  empresa: Parameters<typeof useEmpresaViewModel>[0];
}) {
  const vm = useEmpresaViewModel(empresa);
  return (
    <form
      className="w-full space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        vm.salvar();
      }}
    >
      {secoes.map(({ titulo, larguras }) => (
        <fieldset key={titulo} className="min-w-0">
          <legend className="mb-3 w-full border-b pb-2 text-sm font-semibold">
            {titulo}
          </legend>
          <div className="grid gap-4 md:grid-cols-12">
            {camposEmpresa.map(([campo, label, maxLength, exigido]) => {
              const largura = larguras[campo];
              if (!largura) return null;
              return (
                <div key={campo} className={largura}>
                  <Campo
                    label={exigido ? `${label} *` : label}
                    value={vm.valores[campo]}
                    onChange={(event) => vm.alterar(campo, event.target.value)}
                    erro={vm.erros[campo]}
                    disabled={vm.ocupado}
                    maxLength={maxLength}
                    type={campo === "email" ? "email" : "text"}
                    inputMode={campo === "cnpj" || campo === "cep" ? "numeric" : campo === "telefone" ? "tel" : undefined}
                    placeholder={campo === "numero" ? "Ex.: 42 ou S/N" : undefined}
                  />
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-col gap-2 border-t pt-4 md:flex-row md:items-center md:justify-end">
        {vm.erro && <p role="alert" className="text-sm text-destructive">{vm.erro}</p>}
        <Button type="submit" disabled={vm.ocupado}>
          {vm.ocupado ? "Salvando…" : "Salvar empresa"}
        </Button>
      </div>
    </form>
  );
}

export default function PageEmpresa() {
  const consulta = useEmpresa();
  return (
    <section className="space-y-4 p-4 md:p-6">
      <h2 className="text-xl font-semibold">Empresa</h2>
      {consulta.isPending && <p role="status">Carregando empresa…</p>}
      {consulta.isError && !consulta.data && <div className="space-y-2">
        <p role="alert">{consulta.error.message}</p>
        <Button onClick={() => void consulta.refetch()}>Tentar novamente</Button>
      </div>}
      {consulta.data && <FormularioEmpresa empresa={consulta.data.empresa} />}
    </section>
  );
}
