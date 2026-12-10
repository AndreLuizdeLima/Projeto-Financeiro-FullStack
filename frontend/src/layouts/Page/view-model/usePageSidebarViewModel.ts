import { useState } from "react";
import { matchPath, useLocation, useNavigate } from "react-router";
import { useSidebar } from "@/components/ui/sidebar";
import { businessModules, futureModules, moduleForPath, sharedNavigationItems } from "@/modules/registry";

export const usePageSidebarViewModel = () => {
  const { pathname, search } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();

  const navigate = useNavigate();
  const [modulePickerOpen, setModulePickerOpen] = useState(false);
  const activeModule = moduleForPath(pathname, search);
  const markActive = (items: typeof sharedNavigationItems) => items.map((item) => ({
    ...item,
    isActive: !!matchPath({ path: item.to, end: true }, pathname),
  }));

  const items = markActive(activeModule.navigation);
  const generalItems = sharedNavigationItems.map((item) => ({
    isActive: !!matchPath({ path: item.to, end: false }, pathname),
    ...item,
    to: `${item.to}?modulo=${encodeURIComponent(activeModule.id)}`,
  }));

  const handleNavigate = () => {
    setModulePickerOpen(false);
    if (isMobile) setOpenMobile(false);
  };

  const selectModule = (id: string) => {
    const selected = businessModules.find((module) => module.id === id && module.available);
    if (selected) { navigate(selected.home); handleNavigate(); }
  };

  return { items, generalItems, futureModules, modulePickerOpen, setModulePickerOpen, handleNavigate, activeModule, modules: businessModules.filter((module) => module.available), selectModule };
};
