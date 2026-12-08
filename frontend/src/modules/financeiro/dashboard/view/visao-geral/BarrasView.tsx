import { moeda } from "../../model/visao-geral";

export type Barra = { chave: string; rotulo: string; valor: string };

export const BarrasView = ({
  itens,
  cor,
  vazio,
}: {
  itens: Barra[];
  cor: string;
  vazio: string;
}) => {
  if (itens.length === 0)
    return <p className="py-8 text-sm text-muted-foreground">{vazio}</p>;
  const maximo = Math.max(...itens.map((i) => Math.abs(Number(i.valor))), 1);
  return (
    <ul className="flex flex-col gap-3">
      {itens.map((item) => {
        const negativo = Number(item.valor) < 0;
        const largura = (Math.abs(Number(item.valor)) / maximo) * 100;
        return (
          <li key={item.chave} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate" title={item.rotulo}>
                {item.rotulo}
              </span>
              <span
                className={`shrink-0 font-medium tabular-nums ${negativo ? "text-red-700" : ""}`}
              >
                {moeda(item.valor)}
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted" aria-hidden="true">
              <div
                className={`h-2 rounded-full ${negativo ? "bg-red-500" : cor}`}
                style={{ width: `${Math.max(largura, 2)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
};
