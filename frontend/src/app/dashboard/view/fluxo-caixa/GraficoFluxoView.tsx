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
import type { MesFluxo } from "../../model/fluxo-caixa";

registerECharts([
  BarChart,
  LineChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  SVGRenderer,
]);

const numero = (v: string) => Number(v);

export const GraficoFluxoView = ({
  meses,
  mesSelecionado,
}: {
  meses: MesFluxo[];
  mesSelecionado: string;
}) => {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    const chart = init(container.current, null, { renderer: "svg" });
    // A linha projetada começa no último saldo realizado para as duas se ligarem.
    const ultimoRealizado = meses.findLastIndex(
      (m) => m.saldoFinal !== null && !m.saldoProjetado,
    );
    const saldoRealizado = meses.map((m) =>
      m.saldoFinal !== null && !m.saldoProjetado ? numero(m.saldoFinal) : null,
    );
    const saldoProjetado = meses.map((m, i) =>
      m.saldoFinal !== null && (m.saldoProjetado || i === ultimoRealizado)
        ? numero(m.saldoFinal)
        : null,
    );
    const temProjecao = meses.some((m) => m.saldoProjetado);
    const barra = (
      name: string,
      stack: string,
      color: string,
      data: number[],
    ) => ({
      name,
      type: "bar",
      stack,
      data,
      itemStyle: { color },
      barMaxWidth: 18,
      emphasis: { focus: "series" },
    });

    chart.setOption({
      grid: { left: 16, right: 16, top: 40, bottom: 16, containLabel: true },
      legend: { top: 0, type: "scroll", textStyle: { color: "#64748b" } },
      tooltip: {
        trigger: "axis",
        renderMode: "richText",
        valueFormatter: (v: number | null) =>
          v === null || v === undefined ? "—" : formatarMoeda(v),
      },
      xAxis: {
        type: "category",
        data: meses.map((m) => mesCurto(m.mes)),
        axisLabel: {
          color: "#64748b",
          fontWeight: (_: string, i: number) =>
            meses[i]?.mes === mesSelecionado ? "bold" : "normal",
        },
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
          axisLabel: {
            color: "#64748b",
            formatter: (v: number) => formatarMoeda(v),
          },
          splitLine: { show: false },
        },
      ],
      series: [
        barra(
          "Entradas realizadas",
          "entradas",
          "#16a34a",
          meses.map((m) => numero(m.entradasRealizadas)),
        ),
        barra(
          "Entradas previstas",
          "entradas",
          "#86efac",
          meses.map((m) => numero(m.entradasPrevistas)),
        ),
        barra(
          "Saídas realizadas",
          "saidas",
          "#dc2626",
          meses.map((m) => numero(m.saidasRealizadas)),
        ),
        barra(
          "Saídas previstas",
          "saidas",
          "#fca5a5",
          meses.map((m) => numero(m.saidasPrevistas)),
        ),
        {
          name: "Saldo",
          type: "line",
          yAxisIndex: 1,
          data: saldoRealizado,
          color: "#2563eb",
          lineStyle: { width: 3 },
          symbolSize: 6,
        },
        ...(temProjecao
          ? [
              {
                name: "Saldo projetado",
                type: "line",
                yAxisIndex: 1,
                data: saldoProjetado,
                color: "#2563eb",
                lineStyle: { width: 2, type: "dashed" },
                symbolSize: 6,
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
  }, [meses, mesSelecionado]);

  return (
    <div
      ref={container}
      className="h-96 w-full"
      role="img"
      aria-label="Gráfico de entradas, saídas e saldo por mês, com valores realizados e previstos"
    />
  );
};
