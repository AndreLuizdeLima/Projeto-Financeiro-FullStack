import { useEffect, useRef } from "react";
import { init, use as registerECharts } from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { formatarMoeda } from "@/lib/utils";
import { mesCurto } from "../../model/visao-geral";
import type { PontoInadimplencia } from "../../model/pagar-receber";

registerECharts([
  BarChart,
  LineChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  SVGRenderer,
]);

const pct = (v: number) =>
  `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export const InadimplenciaView = ({
  pontos,
}: {
  pontos: PontoInadimplencia[];
}) => {
  const container = useRef<HTMLDivElement>(null);
  const vazio = pontos.every((p) => p.percentual === null);

  useEffect(() => {
    if (!container.current || vazio) return;
    const chart = init(container.current, null, { renderer: "svg" });
    chart.setOption({
      grid: { left: 16, right: 16, top: 40, bottom: 16, containLabel: true },
      legend: { top: 0, type: "scroll", textStyle: { color: "#64748b" } },
      tooltip: {
        trigger: "axis",
        renderMode: "richText",
      },
      xAxis: {
        type: "category",
        data: pontos.map((p) => mesCurto(p.mes)),
        axisLabel: { color: "#64748b" },
        axisLine: { lineStyle: { color: "#cbd5e1" } },
        axisTick: { show: false },
      },
      yAxis: [
        {
          type: "value",
          axisLabel: {
            color: "#64748b",
            formatter: (v: number) => formatarMoeda(v),
          },
          splitLine: { lineStyle: { color: "#e2e8f0", type: "dashed" } },
        },
        {
          type: "value",
          min: 0,
          axisLabel: { color: "#64748b", formatter: pct },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: "A receber em dia",
          type: "bar",
          stack: "receber",
          barMaxWidth: 24,
          itemStyle: { color: "#86efac" },
          data: pontos.map((p) => Number(p.emAberto) - Number(p.vencido)),
          tooltip: { valueFormatter: (v: number) => formatarMoeda(v) },
        },
        {
          name: "A receber vencido",
          type: "bar",
          stack: "receber",
          barMaxWidth: 24,
          itemStyle: { color: "#f59e0b" },
          data: pontos.map((p) => Number(p.vencido)),
          tooltip: { valueFormatter: (v: number) => formatarMoeda(v) },
        },
        {
          name: "Inadimplência",
          type: "line",
          yAxisIndex: 1,
          color: "#b45309",
          lineStyle: { width: 3 },
          symbolSize: 6,
          connectNulls: true,
          data: pontos.map((p) => p.percentual),
          tooltip: {
            valueFormatter: (v: number | null) =>
              v === null || v === undefined ? "—" : pct(v),
          },
        },
      ],
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [pontos, vazio]);

  if (vazio)
    return (
      <p className="py-8 text-sm text-muted-foreground">
        Nenhuma conta a receber em aberto no período.
      </p>
    );
  return (
    <div
      ref={container}
      className="h-72 w-full"
      role="img"
      aria-label="Gráfico mensal do total a receber em aberto, da parte vencida e do percentual de inadimplência"
    />
  );
};
