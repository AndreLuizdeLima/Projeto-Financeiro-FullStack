import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { mesCurto, moeda, variacao } from "../../model/visao-geral";
import {
  analiseVertical,
  percentual,
  type LinhaDre,
  type Resultado,
} from "../../model/resultado";

const estiloLinha: Record<LinhaDre["tipo"], string> = {
  grupo: "bg-muted font-semibold",
  conta: "",
  subtotal: "border-t-2 font-semibold",
  total: "border-t-2 bg-muted font-bold",
  info: "text-muted-foreground italic",
};

const prefixo = (l: LinhaDre) => {
  if (l.tipo === "subtotal" || l.tipo === "total") return "(=) ";
  if (l.tipo !== "grupo" || l.chave === "grupo-3") return "";
  return l.sinal === -1 ? "(−) " : "(+) ";
};

const Valor = ({ valor, destaque }: { valor: string; destaque?: boolean }) => (
  <TableCell
    className={`text-right whitespace-nowrap tabular-nums ${destaque ? "bg-primary/5" : ""} ${Number(valor) < 0 ? "text-red-700" : Number(valor) === 0 ? "text-muted-foreground" : ""}`}
  >
    {moeda(valor)}
  </TableCell>
);

/** Variação horizontal; para linhas que subtraem do resultado, subir é ruim. */
const Horizontal = ({ linha }: { linha: LinhaDre }) => {
  const pct =
    linha.comparacao === null
      ? null
      : variacao(linha.valores[linha.valores.length - 1], linha.comparacao);
  const bom = pct === null || pct === 0 || pct > 0 === (linha.sinal !== -1);
  return (
    <TableCell
      className={`text-right whitespace-nowrap tabular-nums ${pct === null ? "text-muted-foreground" : bom ? "text-green-700" : "text-red-700"}`}
    >
      {pct === null
        ? "—"
        : `${pct > 0 ? "▲" : pct < 0 ? "▼" : "•"} ${percentual(Math.abs(pct))}`}
    </TableCell>
  );
};

export const TabelaDreView = ({
  dados,
  linhas,
  receitaTotal,
}: {
  dados: Resultado;
  linhas: LinhaDre[];
  receitaTotal: string;
}) => {
  const ultimo = dados.meses.length - 1;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="sticky left-0 z-10 min-w-56 bg-card">
            Conta
          </TableHead>
          {dados.meses.map((mes, i) => (
            <TableHead
              key={mes}
              className={`text-right capitalize ${i === ultimo ? "bg-primary/5 text-foreground" : ""}`}
            >
              {mesCurto(mes)}
            </TableHead>
          ))}
          <TableHead className="text-right">Total</TableHead>
          <TableHead
            className="text-right"
            title="Análise vertical: participação na receita operacional do período"
          >
            AV%
          </TableHead>
          {dados.comparacao && (
            <TableHead
              className="text-right"
              title={`Análise horizontal: ${mesCurto(dados.meses[ultimo])} comparado a ${mesCurto(dados.comparacao.mes)}`}
            >
              AH% vs {mesCurto(dados.comparacao.mes)}
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {linhas.map((l) => (
          <TableRow key={l.chave} className={estiloLinha[l.tipo]}>
            <TableCell
              className={`sticky left-0 z-10 ${l.tipo === "grupo" || l.tipo === "total" ? "bg-muted" : "bg-card"}`}
            >
              <span
                className="block truncate"
                style={{
                  paddingLeft: `${l.tipo === "conta" ? l.nivel * 1 : 0}rem`,
                }}
                title={l.nome}
              >
                {prefixo(l)}
                {l.codigo && l.tipo === "conta" && (
                  <span className="mr-1 text-muted-foreground">{l.codigo}</span>
                )}
                {l.nome}
              </span>
            </TableCell>
            {l.valores.map((valor, i) => (
              <Valor
                key={dados.meses[i]}
                valor={valor}
                destaque={i === ultimo}
              />
            ))}
            <Valor valor={l.total} />
            <TableCell className="text-right whitespace-nowrap text-muted-foreground tabular-nums">
              {l.tipo === "info"
                ? "—"
                : percentual(analiseVertical(l.total, receitaTotal))}
            </TableCell>
            {dados.comparacao &&
              (l.tipo === "info" ? (
                <TableCell className="text-right text-muted-foreground">
                  —
                </TableCell>
              ) : (
                <Horizontal linha={l} />
              ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
