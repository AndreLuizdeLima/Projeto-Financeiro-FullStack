import { NavLink, Navigate, Outlet, useLocation } from "react-router";

const paginas = [["empresa", "Empresa"], ["pessoas", "Pessoas"], ["usuarios", "Usuários"]] as const;

export function RedirecionarConfiguracoes({ pagina }: { pagina: (typeof paginas)[number][0] }) {
  const { search } = useLocation();
  return <Navigate to={{ pathname: `/configuracoes/${pagina}`, search }} replace />;
}

export function ConfiguracoesLayout() {
  const { search } = useLocation();
  return (
    <>
      <header className="space-y-3 border-b px-4 pt-4 md:px-6">
        <h1 className="text-xl font-semibold">Configurações</h1>
        <nav aria-label="Configurações" className="flex flex-wrap gap-4">
          {paginas.map(([path, nome]) => (
            <NavLink
              key={path}
              to={{ pathname: `/configuracoes/${path}`, search }}
              className={({ isActive }) => `border-b-2 pb-2 text-sm ${isActive ? "border-primary font-semibold" : "border-transparent text-muted-foreground"}`}
            >
              {nome}
            </NavLink>
          ))}
        </nav>
      </header>
      <Outlet />
    </>
  );
}
