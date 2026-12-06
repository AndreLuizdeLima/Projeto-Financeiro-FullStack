import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export const Painel = ({
  titulo,
  descricao,
  carregando,
  className = "",
  children,
}: {
  titulo: string;
  descricao?: string;
  carregando: boolean;
  className?: string;
  children: ReactNode;
}) => (
  <Card className={`min-w-0 ${className}`}>
    <CardHeader>
      <CardTitle>
        <h2>{titulo}</h2>
      </CardTitle>
      {descricao && <CardDescription>{descricao}</CardDescription>}
    </CardHeader>
    <CardContent aria-busy={carregando}>
      {carregando ? (
        <div
          role="status"
          className="flex h-40 items-center justify-center gap-2 text-muted-foreground"
        >
          <Spinner aria-hidden="true" /> Carregando…
        </div>
      ) : (
        children
      )}
    </CardContent>
  </Card>
);
