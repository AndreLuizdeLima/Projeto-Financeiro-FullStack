import PagePessoas from "@/modules/configuracoes/pessoas/PageCliente";
import PageEmpresa from "@/modules/configuracoes/empresa/PageEmpresa";
import { ConfiguracoesLayout, RedirecionarConfiguracoes } from "@/modules/configuracoes/ConfiguracoesLayout";
import { financeiroRoutes } from "@/modules/financeiro/routes/routes";
import { fiscalRoutes } from "@/modules/fiscal/routes/routes";
import PageUsuario from "@/core/usuarios/PageUsuario";
import { createBrowserRouter, Navigate } from "react-router";
import { SessionGate } from "./SessionGate";
import LoginPage from "@/core/login/LoginPage";
import PageHome from "@/layouts/Page/PageHome";

export const router = createBrowserRouter([
  {
    element: <SessionGate publicOnly />,
    children: [{ path: "/login", element: <LoginPage /> }],
  },
  {
    element: <SessionGate />,
    children: [
      {
        path: "/",
        element: <PageHome />,
        children: [
          ...financeiroRoutes,
          ...fiscalRoutes,
          { path: "clientes", element: <RedirecionarConfiguracoes pagina="pessoas" /> },
          { path: "usuarios", element: <RedirecionarConfiguracoes pagina="usuarios" /> },
          {
            path: "configuracoes",
            element: <ConfiguracoesLayout />,
            children: [
              { index: true, element: <RedirecionarConfiguracoes pagina="empresa" /> },
              { path: "empresa", element: <PageEmpresa /> },
              { path: "pessoas", element: <PagePessoas /> },
              { path: "usuarios", element: <PageUsuario /> },
            ],
          },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
