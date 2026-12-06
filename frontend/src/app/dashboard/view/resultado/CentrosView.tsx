import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { moeda } from "../../model/visao-geral";
import type { ResultadoCentro } from "../../model/resultado";

export const CentrosView = ({ centros }: { centros: ResultadoCentro[] }) =>
  centros.length === 0 ? (
    <p className="py-8 text-sm text-muted-foreground">
      Nenhuma receita ou despesa no mês.
    </p>
  ) : (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Centro de custo</TableHead>
          <TableHead className="text-right">Receitas</TableHead>
          <TableHead className="text-right">Despesas</TableHead>
          <TableHead className="text-right">Resultado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {centros.map((c) => (
          <TableRow key={c.centroDeCustoId ?? "sem-centro"}>
            <TableCell
              className={
                c.centroDeCustoId === null
                  ? "italic text-muted-foreground"
                  : "font-medium"
              }
            >
              {c.nome}
            </TableCell>
            <TableCell className="text-right tabular-nums text-green-700">
              {moeda(c.receitas)}
            </TableCell>
            <TableCell className="text-right tabular-nums text-red-700">
              {moeda(c.despesas)}
            </TableCell>
            <TableCell
              className={`text-right font-medium tabular-nums ${Number(c.resultado) < 0 ? "text-red-700" : ""}`}
            >
              {moeda(c.resultado)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
