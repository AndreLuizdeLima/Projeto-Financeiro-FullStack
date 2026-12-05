import { useEffect, useRef } from "react";
import { init, use as registerECharts } from "echarts/core";
import { LineChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { formatarMoeda } from "@/lib/utils";
import { dataCurta, type VisaoGeral } from "../../model/visao-geral";
import { Painel } from "./Painel";

registerECharts([
  LineChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  SVGRenderer,
]);

const Grafico = ({ evolucao }: { evolucao: VisaoGeral["evolucaoSaldo"] }) => {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    const chart = init(container.current, null, { renderer: "svg" });
    const valor = (v: string | null) => (v === null ? null : Number(v));
    chart.setOption({
      color: ["#2563eb", "#2563eb"],
      grid: { left: 16, right: 24, top: 40, bottom: 16, containLabel: true },
      legend: {
        top: 0,
        right: 0,
        data: evolucao.projetado ? ["Realizado", "Projetado"] : ["Realizado"],
        textStyle: { color: "#64748b" },
      },
      tooltip: {
        trigger: "axis",
        renderMode: "richText",
        valueFormatter: (v: number | null) =>
          v === null || v === undefined ? "—" : formatarMoeda(v),
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: evolucao.pontos.map((p) => dataCurta(p.data)),
        axisLabel: { color: "#64748b", hideOverlap: true },
        axisLine: { lineStyle: { color: "#cbd5e1" } },
        axisTick: { show: false },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          color: "#64748b",
          formatter: (v: number) => formatarMoeda(v),
        },
        splitLine: { lineStyle: { color: "#e2e8f0", type: "dashed" } },
      },
      series: [
        {
          name: "Realizado",
          type: "line",
          data: evolucao.pontos.map((p) => valor(p.realizado)),
          showSymbol: false,
          lineStyle: { width: 3 },
          areaStyle: { opacity: 0.08 },
        },
        ...(evolucao.projetado
          ? [
              {
                name: "Projetado",
                type: "line",
                data: evolucao.pontos.map((p) => valor(p.projetado)),
                showSymbol: false,
                lineStyle: { width: 2, type: "dashed" },
              },
            ]
          : []),
      ],
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [evolucao]);

  return (
    <div
      ref={container}
      className="h-80 w-full"
      role="img"
      aria-label="Gráfico do saldo diário realizado e projetado no mês"
    />
  );
};

export const EvolucaoDiariaView = ({
  dados,
  carregando,
  filtroBanco,
}: {
  dados?: VisaoGeral;
  carregando: boolean;
  filtroBanco: boolean;
}) => (
  <Painel
    titulo="Evolução do saldo"
    descricao={
      dados?.evolucaoSaldo.projetado
        ? "Saldo diário realizado até hoje e projetado pelas contas em aberto até o fim do mês."
        : filtroBanco
          ? "Saldo diário da conta selecionada. A projeção aparece sem filtro de conta bancária."
          : "Saldo diário realizado no mês."
    }
    carregando={carregando}
    className="lg:col-span-2"
  >
    {dados && dados.evolucaoSaldo.pontos.length > 0 ? (
      <Grafico evolucao={dados.evolucaoSaldo} />
    ) : (
      <p className="py-8 text-sm text-muted-foreground">
        Não há saldo para exibir neste mês.
      </p>
    )}
  </Painel>
);
