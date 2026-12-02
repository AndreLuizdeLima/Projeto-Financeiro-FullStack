import { useAuth } from "@/auth/useAuth";
import { Avatar, AvatarBadge, AvatarFallback } from "./ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Button } from "./ui/button";
import { LogOut } from "lucide-react";
import { Badge } from "./ui/badge";

const AvatarIcon = () => {
  const { logout, user, userLoading, userError, userInitials } = useAuth();

  return (
    <article>
      <Popover>
        <PopoverTrigger aria-label="Abrir menu do usuário">
          <Avatar size="lg">
            <AvatarFallback>{userInitials}</AvatarFallback>
            <AvatarBadge className="bg-green-600 dark:bg-green-800" />
          </Avatar>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-60 max-w-[calc(100vw-2rem)]">
          <div className="flex flex-col gap-2">
            <div className="border-b px-1 pb-3" aria-busy={userLoading}>
              {userLoading ? (
                <p role="status" className="text-sm text-muted-foreground">
                  Carregando perfil…
                </p>
              ) : userError ? (
                <p role="alert" className="text-sm text-destructive">
                  {userError}
                </p>
              ) : user ? (
                <>
                  <p className="wrap-break-word font-medium">{user.nome}</p>
                  <p className="break-all text-sm text-muted-foreground">
                    {user.email}
                  </p>
                </>
              ) : null}
              <Badge className="mt-4 font-semibold" variant="info">
                v2026.10.3
              </Badge>
            </div>
            <Button variant={"default"} onClick={() => logout()}>
              <LogOut /> Sair
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </article>
  );
};

export default AvatarIcon;
