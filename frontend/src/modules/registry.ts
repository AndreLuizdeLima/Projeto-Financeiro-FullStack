import {
  Landmark,
  Settings,
  Users,
  BookOpen,
} from "lucide-react";
import {
  financeiroNavigationItems,
  type NavigationItem,
} from "./financeiro/navigation";

export type BusinessModule = {
  id: string;
  name: string;
  description: string;
  icon: typeof Landmark;
  home: string;
  routePrefix?: string;
  available: boolean;
  navigation: NavigationItem[];
};

export const businessModules: BusinessModule[] = [
  {
    id: "financeiro",
    name: "Financeiro",
    description: "Gestão financeira",
    icon: Landmark,
    home: "/",
    available: true,
    navigation: financeiroNavigationItems,
  },
];

export const futureModules = [
  { id: "departamento-pessoal", name: "Departamento Pessoal", icon: Users },
  { id: "contabil", name: "Contábil", icon: BookOpen },
];

export const sharedNavigationItems: NavigationItem[] = [
  { id: "configuracoes", label: "Configurações", to: "/configuracoes", icon: Settings },
];

export function moduleForPath(pathname: string, search = ""): BusinessModule {
  const isGlobal = pathname === "/usuarios" || sharedNavigationItems.some(
    ({ to }) => pathname === to || pathname.startsWith(`${to}/`),
  );
  if (isGlobal) {
    const moduleId = new URLSearchParams(search).get("modulo");
    return (
      businessModules.find(
        ({ id, available }) => available && id === moduleId,
      ) ?? businessModules[0]
    );
  }
  return (
    businessModules.find(
      ({ routePrefix }) =>
        routePrefix &&
        (pathname === routePrefix || pathname.startsWith(`${routePrefix}/`)),
    ) ?? businessModules[0]
  );
}
