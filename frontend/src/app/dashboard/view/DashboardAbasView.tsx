import { Tabs } from "@base-ui/react/tabs";
import { ABAS, type Aba } from "../model/filtros";
import type { DashboardViewModel } from "../view-model/useDashboardViewModel";
import { ClientesView } from "./ClientesView";
import { FluxoCaixaView } from "./FluxoCaixaView";
import { PagarReceberView } from "./PagarReceberView";
import { ResultadoView } from "./ResultadoView";
import { VisaoGeralView } from "./VisaoGeralView";

export const DashboardAbasView = ({ vm }: { vm: DashboardViewModel }) => (
  <Tabs.Root
    value={vm.filtros.aba}
    onValueChange={(valor) => {
      if (typeof valor === "string" && valor in ABAS)
        vm.alterar({ aba: valor as Aba });
    }}
    className="flex flex-col gap-4"
  >
    <Tabs.List
      aria-label="Relatórios"
      className="relative z-0 flex gap-1 overflow-x-auto border-b"
    >
      {Object.entries(ABAS).map(([valor, texto]) => (
        <Tabs.Tab
          key={valor}
          value={valor}
          className="shrink-0 border-b-2 border-transparent px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-active:border-primary data-active:text-foreground"
        >
          {texto}
        </Tabs.Tab>
      ))}
    </Tabs.List>
    <Tabs.Panel value="visao-geral">
      <VisaoGeralView filtros={vm.filtros} />
    </Tabs.Panel>
    <Tabs.Panel value="fluxo-de-caixa">
      <FluxoCaixaView
        filtros={vm.filtros}
        selecionarMes={(mes) => vm.alterar({ mes })}
      />
    </Tabs.Panel>
    <Tabs.Panel value="resultado">
      <ResultadoView filtros={vm.filtros} />
    </Tabs.Panel>
    <Tabs.Panel value="pagar-receber">
      <PagarReceberView filtros={vm.filtros} />
    </Tabs.Panel>
    <Tabs.Panel value="clientes">
      <ClientesView filtros={vm.filtros} />
    </Tabs.Panel>
  </Tabs.Root>
);
