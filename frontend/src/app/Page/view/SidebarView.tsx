import { Link } from "react-router";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { usePageSidebarViewModel } from "../view-model/usePageSidebarViewModel";

const SidebarView = () => {
  const { items, handleNavigate } = usePageSidebarViewModel();

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className="md:top-(--header-height) md:h-[calc(100svh-var(--header-height))]"
    >
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Navegação principal">
              <SidebarMenu>
                {items.map(({ id, label, to, icon: Icon, isActive }) => (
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
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};

export default SidebarView;
