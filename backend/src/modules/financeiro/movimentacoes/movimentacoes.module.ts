import { Module } from '@nestjs/common';
import { AuthModule } from '@/core/auth/auth.module';
import { OperacoesFinanceirasModule } from '@/modules/financeiro/operacoes/financeiro.module';
import { MovimentacoesController } from './movimentacoes.controller';
@Module({
  imports: [AuthModule, OperacoesFinanceirasModule],
  controllers: [MovimentacoesController],
})
export class MovimentacoesModule {}
