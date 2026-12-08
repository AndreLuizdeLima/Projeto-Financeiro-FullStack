import { Link } from "react-router";
import { Check, ChevronsUpDown } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { usePageSidebarViewModel } from "../view-model/usePageSidebarViewModel";

const SidebarView = () => {
  const {
    items,
    generalItems,
    handleNavigate,
    activeModule,
    modules,
    selectModule,
    modulePickerOpen,
    setModulePickerOpen,
  } = usePageSidebarViewModel();

  const renderItems = (navigation: typeof items) => (
    <SidebarMenu>
      {navigation.map(({ id, label, to, icon: Icon, isActive }) => (
        <SidebarMenuItem key={id}>
          <SidebarMenuButton
            isActive={isActive}
            tooltip={label}
            className="h-auto flex-col items-center gap-1.5 px-1 py-3 text-center text-xs leading-tight text-sidebar-foreground [&>span:last-child]:overflow-visible! [&>span:last-child]:text-clip! [&>span:last-child]:whitespace-normal! [&_svg]:size-5!"
            render={
              <Link
                to={to}
                aria-current={isActive ? "page" : undefined}
                onClick={handleNavigate}
              />
            }
          >
            <Icon />
            <span>{label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className="md:top-(--header-height) md:h-[calc(100svh-var(--header-height))]"
    >
      <SidebarContent>
        <div className="border-b border-sidebar-border p-2">
          <Popover open={modulePickerOpen} onOpenChange={setModulePickerOpen}>
            <PopoverTrigger
              aria-label={`Alterar módulo: ${activeModule.name}`}
              className="flex w-full items-center justify-between gap-1 rounded-md px-1 py-2 text-xs font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring"
            >
              <span>{activeModule.name}</span>
              <ChevronsUpDown className="size-3 shrink-0" />
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-48 gap-1 border border-sidebar-border bg-sidebar p-1.5 text-sidebar-foreground ring-0"
            >
              {modules.map(({ id, name, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectModule(id)}
                  aria-pressed={activeModule.id === id}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-pressed:bg-sidebar-primary aria-pressed:text-sidebar-primary-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring"
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1">{name}</span>
                  {activeModule.id === id && (
                    <Check className="size-4 shrink-0 text-current" />
                  )}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        </div>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Navegação principal">{renderItems(items)}</nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-white">
        <nav aria-label="Configurações globais">
          {renderItems(generalItems)}
        </nav>
      </SidebarFooter>
    </Sidebar>
  );
};

export default SidebarView;
