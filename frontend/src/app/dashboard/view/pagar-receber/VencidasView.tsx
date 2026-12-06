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
import { dataCurta, moeda } from "../../model/visao-geral";
import type { ContaVencida } from "../../model/pagar-receber";

export const VencidasView = ({ contas }: { contas: ContaVencida[] }) =>
  contas.length === 0 ? (
    <p className="py-8 text-sm text-muted-foreground">
      Nenhuma conta vencida em aberto.
    </p>
  ) : (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Conta</TableHead>
          <TableHead>Vencimento</TableHead>
          <TableHead className="text-right">Valor</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {contas.map((conta) => (
          <TableRow key={conta.id}>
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
            <TableCell className="whitespace-nowrap">
              <div className="flex flex-col">
                <span>{dataCurta(conta.dataVencimento)}</span>
                <span className="text-xs text-amber-700">
                  {conta.diasAtraso === 1
                    ? "1 dia de atraso"
                    : `${conta.diasAtraso} dias de atraso`}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-right whitespace-nowrap">
              <div className="flex flex-col items-end gap-1">
                <span className="font-medium tabular-nums">
                  {moeda(conta.valor)}
                </span>
                {Number(conta.encargosEstimados) > 0 && (
                  <span className="text-xs text-muted-foreground">
                    + {moeda(conta.encargosEstimados)} de encargos
                  </span>
                )}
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
