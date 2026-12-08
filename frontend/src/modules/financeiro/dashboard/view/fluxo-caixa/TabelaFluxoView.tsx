import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { mesPorExtenso } from "../../model/filtros";
import { moeda } from "../../model/visao-geral";
import type { MesFluxo } from "../../model/fluxo-caixa";

const Valor = ({
  realizado,
  previsto,
  cor,
}: {
  realizado: string;
  previsto: string;
  cor: string;
}) => (
  <div className="flex flex-col items-end">
    <span
      className={`tabular-nums ${Number(realizado) === 0 ? "text-muted-foreground" : cor}`}
    >
      {moeda(realizado)}
    </span>
    {Number(previsto) !== 0 && (
      <span className="text-xs text-muted-foreground tabular-nums">
        + {moeda(previsto)} previsto
      </span>
    )}
  </div>
);

export const TabelaFluxoView = ({
  meses,
  mesSelecionado,
  mesAtual,
  selecionarMes,
}: {
  meses: MesFluxo[];
  mesSelecionado: string;
  mesAtual: string;
  selecionarMes: (mes: string) => void;
}) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Mês</TableHead>
        <TableHead className="text-right">Entradas</TableHead>
        <TableHead className="text-right">Saídas</TableHead>
        <TableHead className="text-right">Resultado</TableHead>
        <TableHead className="text-right">Saldo final</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {meses.map((m) => {
        const selecionado = m.mes === mesSelecionado;
        return (
          <TableRow
            key={m.mes}
            data-state={selecionado ? "selected" : undefined}
            className={selecionado ? "bg-muted/60" : undefined}
          >
            <TableCell className="whitespace-nowrap">
              <button
                type="button"
                onClick={() => selecionarMes(m.mes)}
                aria-current={selecionado ? "date" : undefined}
                className="flex items-center gap-2 rounded text-left font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {mesPorExtenso(m.mes)}
                {m.mes === mesAtual && <Badge variant="outline">Atual</Badge>}
              </button>
            </TableCell>
            <TableCell className="text-right">
              <Valor
                realizado={m.entradasRealizadas}
                previsto={m.entradasPrevistas}
                cor="text-green-700"
              />
            </TableCell>
            <TableCell className="text-right">
              <Valor
                realizado={m.saidasRealizadas}
                previsto={m.saidasPrevistas}
                cor="text-red-700"
              />
            </TableCell>
            <TableCell
              className={`text-right font-medium tabular-nums ${Number(m.resultado) < 0 ? "text-red-700" : ""}`}
            >
              {moeda(m.resultado)}
            </TableCell>
            <TableCell className="text-right">
              {m.saldoFinal === null ? (
                <span className="text-muted-foreground">—</span>
              ) : (
                <div className="flex flex-col items-end">
                  <span
                    className={`tabular-nums ${m.saldoProjetado ? "italic" : "font-medium"} ${Number(m.saldoFinal) < 0 ? "text-red-700" : ""}`}
                  >
                    {moeda(m.saldoFinal)}
                  </span>
                  {m.saldoProjetado && (
                    <span className="text-xs text-muted-foreground">
                      projetado
                    </span>
                  )}
                </div>
              )}
            </TableCell>
          </TableRow>
        );
      })}
    </TableBody>
  </Table>
);
