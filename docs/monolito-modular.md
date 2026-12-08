# Fluxo ERP — refatoração modular

Data: 07/12/2026.

## 1. Diagnóstico anterior

O backend NestJS possuía módulos irmãos em `src`, compostos por controllers, services, DTOs e entidades TypeORM. `financeiro` já concentrava serviços transacionais, parcelamento, liquidação, saldos, validações e cálculos com big.js. Controllers de contas e movimentações consumiam esses serviços exportados. Dashboard possui consultas SQL próprias. Repositories são os do TypeORM, injetados nos serviços ou obtidos do EntityManager nas transações; não existe camada separada de repositories.

Clientes possui tipo e padrões de plano a pagar, plano a receber, centro de custo e prazo. Ele permanece cadastro financeiro: não foi convertido em participante genérico. Contas referenciam clientes, planos, centros e usuários; liquidações referenciam contas, bancos, formas e usuários; movimentos referenciam esses cadastros e liquidações, além de outros movimentos. Usuários têm relações inversas de autoria com cadastros.

Autenticação usa JWT de acesso/renovação, hashing bcrypt e guard que valida tipo, emissor e audiência. O frontend restaura sessão em AuthProvider e protege rotas com SessionGate. Não foi introduzido modelo novo de permissões. Configuração PostgreSQL vem do ConfigModule; autoLoadEntities e synchronize continuam controlados pelas variáveis existentes. DataSource de implantação lista explicitamente nove entidades e mantém migrations existentes.

O frontend React/TypeScript usava `app` com pastas model/view/view-model por funcionalidade. React Query administra cache e consultas; AuthProvider administra sessão. Models e ViewModels fazem chamadas pelo cliente HTTP autenticado. Layout Page, componentes UI, hooks e lib atendem várias telas. Sidebar usava uma lista única; roteamento era plano e protegido. Testes Jest existentes cobrem serviços, validações, cálculos, perfil e respostas públicas; não há diretório/configuração de integração/e2e, apesar do script test:e2e legado. Frontend não possui runner de testes configurado.

## 2. Estrutura adotada

```text
backend/src/
  core/{auth,users}/
  modules/
    financeiro/
      financeiro.module.ts
      operacoes/  # antigo financeiro: entidades, cálculos, DTOs e serviços
      contas/
      movimentacoes/
      dashboard/
      cliente/
      conta-bancaria/
      centro-de-custo/
      formas-recebimento/
      plano-de-contas/
    fiscal/fiscal.module.ts
  shared/  # paginação e testes transversais existentes
  config/
  database/  # DataSource e migrations preservados
  app.module.ts
```

FinanceiroModule agrega funcionalidades. OperacoesFinanceirasModule é o módulo interno de serviços exportados, evitando um ciclo entre o agregador e seus filhos. FiscalModule está vazio. Core mantém identidade; relações ORM inversas com Financeiro foram preservadas por compatibilidade, constituindo acoplamento conhecido. Não há integração entre Fiscal e Financeiro, acesso a repositories entre esses domínios ou infraestrutura nova.

```text
frontend/src/
  core/{login,usuarios}/
  auth/
  layouts/Page/
  modules/
    registry.ts
    financeiro/
      routes/routes.tsx
      navigation.ts
      queries/lookups.ts
      dashboard/
      contas/
      movimentacoes/
      clientes/
      contas-bancarias/
      centros-de-custo/
      formas-de-recebimento/
      plano-de-contas/
      cadastros/
    fiscal/
      pages/FiscalPage.tsx
      routes/routes.tsx
  components/  # UI genérica existente
  hooks/
  lib/  # cliente HTTP, cache e utilitários existentes
  router/
```

MVVM foi preservado dentro das funcionalidades. A biblioteca técnica compartilhada continua em lib, hooks e components, sem criar um segundo diretório equivalente. Lookups financeiros passaram para o domínio. Login, usuários e layout são globais.

## 3. Configuração e sidebar

`modules/registry.ts` define identificador, nome, descrição, ícone, rota inicial, disponibilidade, prefixo opcional e navegação. Apenas Financeiro e Fiscal estão disponíveis. Usuários é o item global existente; não foram inventadas páginas de configurações ou conta. O avatar/perfil continua no cabeçalho compartilhado.

O seletor nativo com rótulo acessível fica no topo da sidebar e navega para a rota inicial do módulo. O ViewModel calcula o módulo pela URL a cada render; não existe estado persistido concorrente com o roteador. Fiscal corresponde a `/fiscal` e seus segmentos; demais caminhos usam Financeiro como padrão, inclusive Usuários. Voltar/avançar e acesso direto usam a mesma função. Ao navegar em dispositivo móvel o menu fecha pelo mecanismo existente. O seletor usa a largura da sidebar e as cores do tema existente. Inspeção visual responsiva ainda é pendente.

Para adicionar um domínio: criar módulo Nest, registrar no AppModule, adicionar rotas protegidas e entrada no registry. A configuração de menus não concede autorização. Integrações futuras devem expor serviços/contratos públicos; não importar repositories privados de outro domínio.

## 4. Compatibilidade e banco

URLs, métodos, decorators, DTOs, validações, status, queries, paginação e respostas dos controllers foram preservados; alterações nesses arquivos se limitam a imports e formatação. Frontend mantém todos os caminhos financeiros anteriores, `/usuarios` e `/login`; adiciona somente `/fiscal`, dentro do mesmo SessionGate e layout. Não foi necessário criar aliases ou redirecionamentos novos.

Nenhuma migration, tabela, coluna ou relacionamento foi alterado. Configuração de sincronização permaneceu igual. Nenhuma operação no banco foi executada. DataSource foi atualizado para os novos imports. Os metadados foram construídos localmente sem conexão: `centro_de_custo`, `cliente`, `conta_bancaria`, `contas`, `formas_recebimento`, `liquidacoes`, `movimentacoes`, `plano_de_conta`, `user`.

A compatibilidade de código e dos metadados foi verificada; respostas HTTP ao vivo e coleções Postman não foram executadas. big.js e regras monetárias foram mantidos.

## 5. Validações

| Verificação | Resultado |
| --- | --- |
| Jest antes | 18 suítes, 299 testes aprovados, 2,561 s |
| Jest depois | 18 suítes, 299 testes aprovados, 2,104 s |
| Build backend | Aprovado (Nest + tsc-alias) |
| Build frontend | Aprovado (tsc -b + Vite); aviso de bundle grande já existia |
| Lint backend | Aprovado, sem desabilitar regras |
| Lint frontend | Mesmo erro anterior em hooks/use-mobile.ts: react-hooks/set-state-in-effect |
| Typecheck incluindo specs backend | Mesmos três erros anteriores, confirmados também em cópia do HEAD anterior |
| Metadados TypeORM | Nove entidades carregadas e relacionamentos resolvidos sem banco |
| Configuração da navegação | Aprovada com scripts/check-modular-navigation.mjs |
| Inicialização backend | Parcial: inicializa módulos, conexão indisponível (EPERM em alvo local isolado) |
| Integração/e2e/browser | Não executados; não há suíte configurada no checkout |

O typecheck adicional de specs aponta construções dos mocks em users-profile.spec.ts e cadastro-respostas.spec.ts e retorno de afterEach em dashboard.service.spec.ts. Não são regressões. O caminho de exclusão dos auxiliares de teste no tsconfig.build.json foi atualizado junto com a movimentação; os mesmos auxiliares continuam fora do build de produção e continuam executados pelo Jest.

Comandos reproduzíveis:

```sh
cd backend
npm run build
npm test -- --runInBand
npx eslint '{src,apps,libs,test}/**/*.ts'
npx tsc --noEmit -p tsconfig.spec.json
cd ../frontend
npm run build
npm run lint
cd ..
node scripts/check-modular-navigation.mjs
```

## 6. Riscos e próximos passos

Ainda requer validação com PostgreSQL de teste e sessão autenticada em navegador: login/renovação/logout, endpoints financeiros, troca de módulos, atualização em `/fiscal`, histórico e sidebar em viewport móvel. A checagem de navegação valida a configuração e resolução de caminhos, não substitui interação de navegador. Para implantação, limpar artefatos de build antigos e reconstruir a imagem, sem reutilizar dist com arquivos de caminhos anteriores.

A separação atual é incremental. SQL de dashboard e relações inversas em User continuam acoplamentos existentes; não se justifica removê-los alterando contratos ou persistência nesta etapa. A extração futura de participantes compartilhados deve ser decidida quando houver uso real em outro domínio, mediante contrato explícito que preserve os padrões financeiros.

Fiscal permanece página informativa e módulo vazio, sem endpoints ou dados fictícios. Departamento Pessoal e Contábil não têm rotas nem menus. Ao implementá-los, manter entidades e regras no próprio domínio, definir contratos de integração reais e acrescentar testes de negócio e autorização correspondentes. Não antecipar filas, multi-tenancy ou infraestrutura independente.
