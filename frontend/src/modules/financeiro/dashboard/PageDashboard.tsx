import { DashboardAbasView } from "./view/DashboardAbasView";
import { DashboardFiltrosView } from "./view/DashboardFiltrosView";
import { useDashboardViewModel } from "./view-model/useDashboardViewModel";

const PageDashboard = () => {
  const vm = useDashboardViewModel();
  return (
    <article className="flex flex-col gap-4 p-2">
      <header className="flex flex-col gap-1 py-2">
        <h1 className="text-2xl font-semibold">Resumo financeiro</h1>
        <p className="text-sm text-muted-foreground">{vm.periodo}</p>
      </header>
      <DashboardFiltrosView vm={vm} />
      <DashboardAbasView vm={vm} />
    </article>
  );
};

export default PageDashboard;
