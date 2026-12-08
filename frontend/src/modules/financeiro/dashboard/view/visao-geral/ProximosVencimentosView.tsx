import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { dataCurta, moeda, type VisaoGeral } from "../../model/visao-geral";

export const ProximosVencimentosView = ({
  itens,
  hoje,
}: {
  itens: VisaoGeral["proximosVencimentos"];
  hoje: string;
}) =>
  itens.length === 0 ? (
    <p className="py-8 text-sm text-muted-foreground">
      Nenhuma conta em aberto vence a partir de hoje.
    </p>
  ) : (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Vencimento</TableHead>
          <TableHead>Conta</TableHead>
          <TableHead className="text-right">Valor</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {itens.map((conta) => (
          <TableRow key={conta.id}>
            <TableCell className="whitespace-nowrap">
              {conta.dataVencimento === hoje
                ? "Hoje"
                : dataCurta(conta.dataVencimento)}
            </TableCell>
            <TableCell className="min-w-0">
              <Link
                to={
                  conta.tipo === "PAGAR"
                    ? "/contas-a-pagar"
                    : "/contas-a-receber"
                }
                className="flex flex-col rounded outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="truncate font-medium">{conta.descricao}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {conta.clienteNome}
                </span>
              </Link>
            </TableCell>
            <TableCell className="text-right whitespace-nowrap">
              <div className="flex flex-col items-end gap-1">
                <span className="font-medium tabular-nums">
                  {moeda(conta.valor)}
                </span>
                <Badge
                  variant={conta.tipo === "PAGAR" ? "destructive" : "outline"}
                  className={
                    conta.tipo === "PAGAR"
                      ? undefined
                      : "border-transparent bg-green-500/10 text-green-700"
                  }
                >
                  {conta.tipo === "PAGAR" ? "A pagar" : "A receber"}
                </Badge>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
