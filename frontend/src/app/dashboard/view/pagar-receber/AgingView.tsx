import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { moeda } from "../../model/visao-geral";
import type { LinhaAging, ValorQuantidade } from "../../model/pagar-receber";

const Celula = ({
  item,
  maximo,
  cor,
}: {
  item: ValorQuantidade;
  maximo: number;
  cor: string;
}) => (
  <TableCell className="min-w-28 text-right">
    <div className="flex flex-col items-end gap-1">
      <span className="font-medium tabular-nums">
        {item.quantidade === 0 ? "—" : moeda(item.valor)}
      </span>
      {item.quantidade > 0 && (
        <span className="text-xs text-muted-foreground">
          {item.quantidade === 1 ? "1 conta" : `${item.quantidade} contas`}
        </span>
      )}
      <div className="h-1.5 w-full rounded-full bg-muted" aria-hidden="true">
        <div
          className={`ml-auto h-1.5 rounded-full ${cor}`}
          style={{
            width: `${maximo === 0 ? 0 : (Number(item.valor) / maximo) * 100}%`,
          }}
        />
      </div>
    </div>
  </TableCell>
);

const total = (linhas: LinhaAging[], tipo: "receber" | "pagar") =>
  linhas.reduce((soma, l) => soma + Number(l[tipo].valor), 0);

export const AgingView = ({ linhas }: { linhas: LinhaAging[] }) => {
  const maximo = Math.max(
    ...linhas.flatMap((l) => [Number(l.receber.valor), Number(l.pagar.valor)]),
    0,
  );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Situação</TableHead>
          <TableHead className="text-right">A receber</TableHead>
          <TableHead className="text-right">A pagar</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {linhas.map((l) => (
          <TableRow key={l.chave}>
            <TableCell className="font-medium whitespace-normal">
              {l.chave === "a-vencer"
                ? l.rotulo
                : `Vencidas há ${l.rotulo.toLowerCase()}`}
            </TableCell>
            <Celula item={l.receber} maximo={maximo} cor="bg-green-500" />
            <Celula item={l.pagar} maximo={maximo} cor="bg-red-500" />
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell>Total em aberto</TableCell>
          <TableCell className="text-right tabular-nums">
            {moeda(String(total(linhas, "receber")))}
          </TableCell>
          <TableCell className="text-right tabular-nums">
            {moeda(String(total(linhas, "pagar")))}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
};
