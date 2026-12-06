import { ChevronLeft, ChevronRight, FilterX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SeletorPesquisavel } from "@/components/ui/seletor-pesquisavel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COMPARACOES, type Comparacao } from "../model/filtros";
import type { DashboardViewModel } from "../view-model/useDashboardViewModel";

export const DashboardFiltrosView = ({ vm }: { vm: DashboardViewModel }) => (
  <div
    role="group"
    aria-label="Filtros do dashboard"
    className="grid grid-cols-1 items-end gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[auto_repeat(5,minmax(0,1fr))_auto]"
  >
    <div className="flex min-w-0 flex-col gap-2">
      <Label id="dashboard-periodo-label">Período</Label>
      <div
        role="group"
        aria-labelledby="dashboard-periodo-label"
        className="flex items-center gap-1"
      >
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Mês anterior"
          onClick={vm.mesAnterior}
        >
          <ChevronLeft />
        </Button>
        <span
          aria-live="polite"
          className="min-w-36 flex-1 text-center text-sm font-medium"
        >
          {vm.periodo}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Próximo mês"
          onClick={vm.proximoMes}
        >
          <ChevronRight />
        </Button>
        {!vm.noMesAtual && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={vm.irParaMesAtual}
          >
            Hoje
          </Button>
        )}
      </div>
    </div>
    <SeletorPesquisavel
      label="Conta bancária"
      opcional
      opcoes={vm.opcoes.contaBancariaId}
      value={vm.filtros.contaBancariaId}
      onValueChange={(id) => vm.alterar({ contaBancariaId: id })}
      disabled={vm.carregandoOpcoes}
    />
    <SeletorPesquisavel
      label="Centro de custo"
      opcional
      opcoes={vm.opcoes.centroDeCustoId}
      value={vm.filtros.centroDeCustoId}
      onValueChange={(id) => vm.alterar({ centroDeCustoId: id })}
      disabled={vm.carregandoOpcoes}
    />
    <SeletorPesquisavel
      label="Plano de contas"
      opcional
      opcoes={vm.opcoes.planoDeContaId}
      value={vm.filtros.planoDeContaId}
      onValueChange={(id) => vm.alterar({ planoDeContaId: id })}
      disabled={vm.carregandoOpcoes}
    />
    <SeletorPesquisavel
      label="Cliente ou fornecedor"
      opcional
      opcoes={vm.opcoes.clienteId}
      value={vm.filtros.clienteId}
      onValueChange={(id) => vm.alterar({ clienteId: id })}
      disabled={vm.carregandoOpcoes}
    />
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor="dashboard-comparar">Comparar com</Label>
      <Select
        items={COMPARACOES}
        value={vm.filtros.comparar}
        onValueChange={(valor) => {
          if (valor && valor in COMPARACOES)
            vm.alterar({ comparar: valor as Comparacao });
        }}
      >
        <SelectTrigger id="dashboard-comparar" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(COMPARACOES).map(([valor, texto]) => (
            <SelectItem key={valor} value={valor}>
              {texto}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
    <Button
      type="button"
      variant="outline"
      className="sm:col-span-2 sm:justify-self-end lg:col-span-3 2xl:col-span-1"
      onClick={vm.limparFiltros}
      disabled={vm.filtrosAtivos === 0}
    >
      <FilterX />
      Limpar filtros
      {vm.filtrosAtivos > 0 && ` (${vm.filtrosAtivos})`}
    </Button>
    {vm.erroOpcoes && (
      <div
        role="alert"
        className="flex flex-wrap items-center gap-3 text-sm text-destructive sm:col-span-2 lg:col-span-3 2xl:col-span-7"
      >
        {vm.erroOpcoes}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={vm.tentarNovamente}
        >
          Tentar novamente
        </Button>
      </div>
    )}
  </div>
);
