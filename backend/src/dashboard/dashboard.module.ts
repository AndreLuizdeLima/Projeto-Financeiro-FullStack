import { Module } from '@nestjs/common';
import { AuthModule } from '@/auth/auth.module';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { VisaoGeralService } from './visao-geral.service';
import { FluxoCaixaService } from './fluxo-caixa.service';

@Module({
  imports: [AuthModule],
  controllers: [DashboardController],
  providers: [DashboardService, VisaoGeralService, FluxoCaixaService],
})
export class DashboardModule {}
