import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FiltrosDashboard } from "../model/filtros";
import { mesPorExtenso } from "../model/filtros";
import {
  NIVEIS_DETALHE,
  useResultadoViewModel,
  type NivelDetalhe,
} from "../view-model/useResultadoViewModel";
import { CentrosView } from "./resultado/CentrosView";
import { TabelaDreView } from "./resultado/TabelaDreView";
import { Painel } from "./visao-geral/Painel";

export const ResultadoView = ({ filtros }: { filtros: FiltrosDashboard }) => {
  const vm = useResultadoViewModel(filtros);
  const { dados, carregando } = vm;

  if (vm.erro)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center gap-3 rounded-xl border p-6 text-sm text-destructive"
      >
        {vm.erro}
        <Button type="button" variant="outline" onClick={vm.tentarNovamente}>
          Tentar novamente
        </Button>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <Painel
        titulo="Demonstração do resultado (DRE gerencial)"
        descricao="Regime de caixa: receitas e despesas pelo plano de contas nos 6 meses até o período selecionado. Juros e multas das liquidações aparecem no resultado financeiro."
        carregando={carregando}
      >
        {dados && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex min-w-48 flex-col gap-2">
                <Label htmlFor="resultado-detalhe">Nível de detalhe</Label>
                <Select
                  items={NIVEIS_DETALHE}
                  value={vm.detalhe}
                  onValueChange={(valor) => {
                    if (valor && valor in NIVEIS_DETALHE)
                      vm.alterarDetalhe(valor as NivelDetalhe);
                  }}
                >
                  <SelectTrigger id="resultado-detalhe" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(NIVEIS_DETALHE).map(([valor, texto]) => (
                      <SelectItem key={valor} value={valor}>
                        {texto}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground">
                AV%: participação na receita operacional do período.
                {dados.comparacao &&
                  " AH%: variação do mês selecionado em relação à comparação."}
              </p>
            </div>
            <TabelaDreView
              dados={dados}
              linhas={vm.linhas}
              receitaTotal={vm.receitaTotal}
            />
          </div>
        )}
      </Painel>
      <Painel
        titulo="Resultado por centro de custo"
        descricao={`Receitas, despesas e resultado em ${mesPorExtenso(filtros.mes).toLowerCase()}, incluindo juros e multas.`}
        carregando={carregando}
      >
        {dados && <CentrosView centros={dados.centros} />}
      </Painel>
    </div>
  );
};
