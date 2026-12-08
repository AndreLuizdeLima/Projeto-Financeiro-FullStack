import { useEffect, useRef } from "react";
import { init, use as registerECharts } from "echarts/core";
import { PieChart } from "echarts/charts";
import { TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import {
  useContasStatusViewModel,
  type DadosDonutContas,
} from "../view-model/useContasStatusViewModel";

registerECharts([PieChart, TooltipComponent, SVGRenderer]);

const DonutContas = ({
  dados,
  titulo,
}: {
  dados: DadosDonutContas;
  titulo: string;
}) => {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current || dados.total === 0) return;
    const chart = init(container.current, null, { renderer: "svg" });
    chart.setOption({
      tooltip: {
        trigger: "item",
        renderMode: "richText",
        formatter: "{b}: {c} contas ({d}%)",
      },
      series: [
        {
          type: "pie",
          radius: ["60%", "82%"],
          label: { show: false },
          data: dados.series,
        },
      ],
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [dados]);

  return (
    <>
      {dados.total > 0 ? (
        <div className="relative">
          <div
            ref={container}
            className="h-64 w-full"
            role="img"
            aria-label={`${titulo}: ${dados.total} contas. Distribuição na legenda abaixo.`}
          />
          <div
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
            aria-hidden="true"
          >
            <span className="text-3xl font-semibold tabular-nums">
              {dados.total}
            </span>
            <span className="text-sm text-muted-foreground">contas no mês</span>
          </div>
        </div>
      ) : (
        <p className="flex h-64 items-center justify-center text-center text-sm text-muted-foreground">
          Nenhuma conta com vencimento neste mês.
        </p>
      )}
      <ul
        className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm"
        aria-label={`Legenda de ${titulo.toLowerCase()}`}
      >
        {dados.series.map((item) => (
          <li key={item.name} className="flex items-center gap-2">
            <span
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: item.itemStyle.color }}
              aria-hidden="true"
            />
            <span>{item.name}</span>
            <span className="ml-auto font-medium tabular-nums">
              {item.value}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
};

const ContasStatusView = ({ mes }: { mes: string }) => {
  const { pagar, receber, loading, error } = useContasStatusViewModel(mes);
  return (
    <section
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      aria-label="Contas por status"
    >
      {[
        { titulo: "Contas a pagar", dados: pagar },
        { titulo: "Contas a receber", dados: receber },
      ].map(({ titulo, dados }) => (
        <Card key={titulo} className="min-w-0">
          <CardHeader>
            <CardTitle>
              <h2>{titulo}</h2>
            </CardTitle>
            <CardDescription>
              Situação atual das contas com vencimento no mês selecionado.
            </CardDescription>
          </CardHeader>
          <CardContent aria-busy={loading}>
            {loading ? (
              <div
                role="status"
                className="flex h-80 items-center justify-center gap-2 text-muted-foreground"
              >
                <Spinner aria-hidden="true" /> Carregando contas…
              </div>
            ) : error ? (
              <p role="alert" className="py-8 text-sm text-destructive">
                {error}
              </p>
            ) : dados ? (
              <DonutContas dados={dados} titulo={titulo} />
            ) : null}
          </CardContent>
        </Card>
      ))}
    </section>
  );
};

export default ContasStatusView;
