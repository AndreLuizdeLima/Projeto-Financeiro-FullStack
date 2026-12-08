import { Badge } from "@/components/ui/badge";
import { CadastroView, type Coluna } from "@/modules/financeiro/cadastros/view/CadastroView";
import { formatarDocumento, formatarTelefone } from "@/lib/documento";
import { TIPOS_CLIENTE, type Cliente } from "./model/clientes";
import { useClienteViewModel } from "./view-model/useClienteViewModel";
import { ClienteFormulario } from "./view/ClienteFormulario";

const colunas: Coluna<Cliente>[] = [
  {
    titulo: "Nome",
    valor: (item) => (
      <div className="flex flex-col">
        <span className="font-medium">{item.nomeFantasia}</span>
        <span className="text-xs text-muted-foreground">
          {item.razaoSocial}
        </span>
      </div>
    ),
  },
  {
    titulo: "Tipo",
    valor: (item) => (
      <Badge variant="outline" className="whitespace-nowrap">
        {TIPOS_CLIENTE[item.tipo]}
      </Badge>
    ),
  },
  {
    titulo: "CPF/CNPJ",
    valor: (item) => (
      <span className="whitespace-nowrap tabular-nums">
        {formatarDocumento(item.documento)}
      </span>
    ),
  },
  {
    titulo: "Contato",
    valor: (item) =>
      item.email || item.telefone ? (
        <div className="flex flex-col text-xs">
          {item.email && <span>{item.email}</span>}
          {item.telefone && (
            <span className="whitespace-nowrap text-muted-foreground">
              {formatarTelefone(item.telefone)}
            </span>
          )}
        </div>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
];

const PageCliente = () => {
  const vm = useClienteViewModel();
  return (
    <CadastroView
      titulo="Clientes e fornecedores"
      singular="Cliente ou fornecedor"
      colunas={colunas}
      vm={vm}
      largura="2xl"
      formulario={(props) => <ClienteFormulario {...props} />}
    />
  );
};
export default PageCliente;
