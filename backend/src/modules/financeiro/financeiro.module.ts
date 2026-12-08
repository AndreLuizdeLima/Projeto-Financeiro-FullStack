import { Module } from '@nestjs/common';
import { ClienteModule } from './cliente/cliente.module';
import { ContaBancariaModule } from './conta-bancaria/conta-bancaria.module';
import { CentroDeCustoModule } from './centro-de-custo/centro-de-custo.module';
import { FormasRecebimentoModule } from './formas-recebimento/formas-recebimento.module';
import { PlanoDeContasModule } from './plano-de-contas/plano-de-contas.module';
import { ContasModule } from './contas/contas.module';
import { MovimentacoesModule } from './movimentacoes/movimentacoes.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ClienteModule,
    ContaBancariaModule,
    CentroDeCustoModule,
    FormasRecebimentoModule,
    PlanoDeContasModule,
    ContasModule,
    MovimentacoesModule,
    DashboardModule,
  ],
})
export class FinanceiroModule {}
