# Configurações do Fluxo ERP

## Dependências e transição

| Consumidor | Dependência preservada |
| --- | --- |
| Contas a pagar e receber | `operacoes/contas.service.ts`, FK `clienteId` e validação do papel na criação ou troca de vínculo |
| Movimentações e liquidações | `operacoes/movimentacoes.service.ts`, FK `clienteId` e contraparte dos títulos no histórico |
| Dashboards | `dashboard/clientes.service.ts` consulta a tabela física `cliente`; filtros usam o lookup financeiro |
| Formulários | `conta-formulario.ts` seleciona por papel e situação; o ViewModel aplica plano, centro e prazo |
| Autoria | `User.clientesCriados` e FK `criadoPorId` permanecem |
| Banco | Duas migrações antigas precedem documento, papel e preferências no modelo atual; a migração nova aceita essa base e a estrutura já atualizada |

O módulo de Cadastros mantém a tabela `cliente` e seus IDs. `/pessoas` usa os mesmos campos de transporte, permite `tipo: null` e nome fantasia omitido ou vazio. A natureza da pessoa é derivada do documento. O campo legado `razaoSocial` representa o nome completo quando o documento é CPF. O banco mantém o nome fantasia vazio quando omitido. `/cliente` conserva o contrato de escrita existente, com papel e fantasia obrigatórios na criação, e lista só pessoas habilitadas. Os atalhos antigos `/clientes` e `/usuarios` redirecionam para Configurações e mantêm a consulta da URL. O cadastro de Usuários usa a mesma sessão e as mesmas rotas de API anteriores. O Financeiro continua responsável pela validação de papéis e preferências. O repositório contém os consumidores internos acima. O Context Graph exige uma sessão Postman autenticada. A CLI disponível estava desconectada, conforme `postman whoami`. Consumidores externos seguem sem verificação.

`GET /empresa` devolve um objeto com a propriedade empresa, cujo valor é nulo antes do primeiro cadastro. `PUT /empresa` grava o cadastro único e exige razão social, CNPJ, logradouro, número (aceita S/N), bairro, município, UF e CEP. Fantasia, complemento, e-mail e telefone são opcionais. As duas rotas exigem sessão autenticada.

## Migração e retorno

Antes de migrar, obtenha um backup e restaure uma cópia isolada. Compare IDs, documentos normalizados, vínculos, dados bancários e preferências antes e depois. Duplicatas normalizadas interrompem a migração. Corrija os registros na origem mediante revisão, preservando referências.

O `down` mantém as colunas reconciliadas com o modelo anterior da aplicação. Ele exige que Empresa esteja vazia e que não existam pessoas sem papel. Para voltar depois de gravar esses dados, preserve um backup pós-migração e restaure o backup pré-migração em outra base antes de trocar o aplicativo. Revise as escritas posteriores para reaplicá-las com controle.

Em uma cópia isolada, compile o backend e execute `npm run deploy:database` com as variáveis `DB_DATABASE_*` apontadas para essa cópia. Se as migrações iniciais ainda estiverem pendentes, informe também as variáveis de inicialização de usuário descritas em `deploy/README.md`.

## Verificações executadas

- PostgreSQL 17 em contêiner descartável, com dados sintéticos. A migração rejeitou dois documentos que se tornariam iguais após normalização. Após corrigir a fixture, os dois IDs e os vínculos de conta e movimentação foram preservados. A reversão e a reaplicação preservaram Pix, dados bancários, plano, centro e prazo.
- API autenticada contra o PostgreSQL de teste. Verificados cadastro e edição da empresa, rejeição de CNPJ inválido e de CPF repetido, exclusão de pessoas neutras da lista legada, bloqueio de papel incompatível ou cadastro inativo, consulta histórica, criação e edição de títulos, liquidação, estorno, cancelamento e respostas dos dashboards.
- Builds de backend e frontend, 301 testes de backend, lint direcionado e `node scripts/check-modular-navigation.mjs`.
- A inspeção no navegador ficou bloqueada pelo ambiente de acesso visual. O lint global do frontend apontou a regra `react-hooks/set-state-in-effect` em `src/hooks/use-mobile.ts`.
