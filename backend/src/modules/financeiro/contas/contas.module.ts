import { Module } from '@nestjs/common';
import { AuthModule } from '@/core/auth/auth.module';
import { OperacoesFinanceirasModule } from '@/modules/financeiro/operacoes/financeiro.module';
import { ContasController } from './contas.controller';
@Module({
  imports: [AuthModule, OperacoesFinanceirasModule],
  controllers: [ContasController],
})
export class ContasModule {}
