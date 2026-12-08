import { CalendarClock, Landmark } from "lucide-react";
import CardInfoIcon from "@/components/CardInfoIcon";
import { dataCurta, moeda } from "../../model/visao-geral";
import type { FluxoCaixa } from "../../model/fluxo-caixa";

const diferenca = (saldo: string, base: string) => {
  const valor = Number(saldo) - Number(base);
  if (valor === 0) return "sem variação";
  return `${valor > 0 ? "+" : "−"}${moeda(String(Math.abs(valor)))} vs hoje`;
};

export const ProjecoesView = ({
  dados,
  carregando,
}: {
  dados?: FluxoCaixa;
  carregando: boolean;
}) => {
  const horizontes = dados?.projecoes.length
    ? dados.projecoes
    : [30, 60, 90].map((dias) => ({ dias, data: "", saldo: "" }));
  return (
    <section
      aria-label="Saldo atual e projeções"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <CardInfoIcon
        title="Saldo hoje"
        value={dados ? moeda(dados.saldoHoje) : "—"}
        color="blue"
        icon={<Landmark />}
        loading={carregando}
        detail={dados && `Posição em ${dataCurta(dados.dataReferencia)}`}
      />
      {horizontes.map((p) => {
        const negativo = p.saldo !== "" && Number(p.saldo) < 0;
        return (
          <CardInfoIcon
            key={p.dias}
            title={`Saldo em ${p.dias} dias`}
            value={p.saldo === "" ? "—" : moeda(p.saldo)}
            color={negativo ? "red" : "gray"}
            icon={<CalendarClock />}
            loading={carregando}
            detail={
              dados &&
              (dados.projecaoDisponivel
                ? `Até ${dataCurta(p.data)} · ${diferenca(p.saldo, dados.saldoHoje)}`
                : "Projeção indisponível com filtro de conta bancária")
            }
          />
        );
      })}
    </section>
  );
};
