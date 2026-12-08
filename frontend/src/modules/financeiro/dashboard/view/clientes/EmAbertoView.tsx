import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { moeda } from "../../model/visao-geral";
import type { EmAbertoContraparte } from "../../model/clientes";

export const EmAbertoView = ({
  itens,
  vazio,
}: {
  itens: EmAbertoContraparte[];
  vazio: string;
}) =>
  itens.length === 0 ? (
    <p className="py-8 text-sm text-muted-foreground">{vazio}</p>
  ) : (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nome</TableHead>
          <TableHead className="text-right">Em aberto</TableHead>
          <TableHead className="text-right">Vencido</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {itens.map((item) => (
          <TableRow key={item.clienteId}>
            <TableCell className="min-w-0 whitespace-normal">
              <div className="flex flex-col">
                <span className="font-medium">{item.nome}</span>
                <span className="text-xs text-muted-foreground">
                  {item.quantidade === 1
                    ? "1 conta"
                    : `${item.quantidade} contas`}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
              {moeda(item.emAberto)}
            </TableCell>
            <TableCell className="text-right whitespace-nowrap">
              {Number(item.vencido) === 0 ? (
                <span className="text-muted-foreground">—</span>
              ) : (
                <div className="flex flex-col items-end">
                  <span className="font-medium text-amber-700 tabular-nums">
                    {moeda(item.vencido)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.maiorAtraso === 1
                      ? "até 1 dia de atraso"
                      : `até ${item.maiorAtraso} dias de atraso`}
                  </span>
                </div>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
