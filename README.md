<p align="center">
  <img src="designer/fluxo-logo-texto-descricao-branca.png" alt="Fluxo" width="360" />
</p>

# Fluxo — Gestão Financeira

Sistema Full Stack de **gestão financeira**, em desenvolvimento, com controle de contas a pagar e receber, movimentações financeiras e painéis para acompanhar saldos, resultados e projeções de caixa.

Desenvolvido com NestJS, React e PostgreSQL para aplicar regras de negócio comuns em sistemas financeiros. A versão atual atende à gestão de uma única empresa.

## Tecnologias

![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

## Funcionalidades implementadas

### Cadastros e acesso

- [x] Login com autenticação JWT e rotas protegidas.
- [x] Cadastro de usuários e de clientes/fornecedores.
- [x] Contas financeiras com saldo inicial positivo ou negativo e consulta de saldos.
- [x] Plano de contas hierárquico, com geração de códigos, inativação e reativação.
- [x] Centros de custo e formas de pagamento e recebimento.

### Contas a pagar e receber

- [x] Cadastro, edição e cancelamento de contas, com exclusão quando permitida pelas regras de histórico.
- [x] Classificação por cliente/fornecedor, plano de contas e centro de custo.
- [x] Listagem paginada, filtros por vencimento e situação, identificação de contas vencidas e resumo de valores.
- [x] Prévia de liquidação com cálculo de juros diários e multa por atraso.
- [x] Pagamento e recebimento integral, com seleção de conta financeira e forma de pagamento/recebimento.
- [x] Geração automática da movimentação financeira na liquidação.
- [x] Estorno da liquidação, com reabertura da conta e preservação do histórico.

### Movimentações e saldos

- [x] Lançamentos avulsos de entrada e saída.
- [x] Transferências entre contas financeiras.
- [x] Histórico com filtros, paginação e detalhamento dos vínculos com contas e liquidações.
- [x] Estornos por movimentação inversa, incluindo transferências.
- [x] Saldos acumulados por conta financeira até a data consultada.

### Resumo financeiro e análises

| Painel                   | Funcionalidades                                                                                                                         |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Visão geral              | Indicadores financeiros, evolução diária, receitas e despesas e próximos vencimentos.                                                   |
| Fluxo de caixa           | Entradas e saídas previstas e realizadas, evolução mensal e projeções de saldo para 30, 60 e 90 dias.                                   |
| Resultado                | Demonstrativo gerencial em regime de caixa, organizado pelo plano de contas, comparação entre períodos e resultado por centro de custo. |
| Contas a pagar e receber | Posição em aberto, faixas de atraso, inadimplência, maiores contas vencidas e análise das liquidações.                                  |
| Clientes e fornecedores  | Rankings de recebimentos e pagamentos, comparação com o período anterior e maiores devedores e credores.                                |

Os painéis oferecem filtros por mês, conta financeira, plano de contas, centro de custo e cliente/fornecedor, conforme a análise. Contas em aberto ainda não possuem conta financeira vinculada; por isso, esse filtro não se aplica aos valores em aberto e desabilita as projeções de caixa.

### Limites da versão atual

- As liquidações são integrais: parcelamentos e pagamentos/recebimentos parciais ainda não estão implementados.
- O fechamento de períodos financeiros ainda não está implementado.
- As projeções consideram o valor original das contas abertas com vencimento a partir de hoje. Contas já vencidas são apresentadas separadamente e ficam fora da projeção.
- O sistema permite saldo negativo nas contas financeiras.

## Organização do projeto

- [`backend/`](backend/): API NestJS, persistência com TypeORM, autenticação e regras financeiras.
- [`frontend/`](frontend/): interface React e TypeScript, organizada em Models, Views e ViewModels, com TanStack Query e gráficos ECharts.
- [`deploy/`](deploy/): instruções de implantação com Docker Compose e Nginx.
- [`designer/`](designer/): identidade visual do projeto.
