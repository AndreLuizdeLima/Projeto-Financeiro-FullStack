import { moeda } from "../../model/visao-geral";
import { prazoEmTexto, type RealizadoTipo } from "../../model/pagar-receber";
import { percentual } from "../../model/resultado";

const Coluna = ({
  titulo,
  dados,
  verbo,
  cor,
}: {
  titulo: string;
  dados: RealizadoTipo;
  verbo: string;
  cor: string;
}) => (
  <div className="flex min-w-0 flex-col gap-3">
    <h3 className={`text-sm font-semibold ${cor}`}>{titulo}</h3>
    {dados.quantidade === 0 ? (
      <p className="text-sm text-muted-foreground">
        Nenhuma conta {verbo} no mês.
      </p>
    ) : (
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Contas liquidadas</dt>
        <dd className="text-right font-medium tabular-nums">
          {dados.quantidade}
        </dd>
        <dt className="text-muted-foreground">Valor liquidado</dt>
        <dd className="text-right font-medium tabular-nums">
          {moeda(dados.valor)}
        </dd>
        <dt className="text-muted-foreground">Prazo médio</dt>
        <dd className="text-right font-medium">
          {prazoEmTexto(dados.prazoMedio)}
        </dd>
        <dt className="text-muted-foreground">Em dia</dt>
        <dd className="text-right font-medium tabular-nums">
          {percentual(dados.percentualEmDia)}
        </dd>
        <dt className="text-muted-foreground">Juros</dt>
        <dd className="text-right font-medium tabular-nums">
          {moeda(dados.juros)}
        </dd>
        <dt className="text-muted-foreground">Multas</dt>
        <dd className="text-right font-medium tabular-nums">
          {moeda(dados.multa)}
        </dd>
      </dl>
    )}
  </div>
);

export const RealizadoView = ({
  receber,
  pagar,
}: {
  receber: RealizadoTipo;
  pagar: RealizadoTipo;
}) => (
  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
    <Coluna
      titulo="Recebimentos"
      dados={receber}
      verbo="recebida"
      cor="text-green-700"
    />
    <Coluna titulo="Pagamentos" dados={pagar} verbo="paga" cor="text-red-700" />
  </div>
);
