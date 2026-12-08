import { Module } from '@nestjs/common';
import { AuthModule } from '@/core/auth/auth.module';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { VisaoGeralService } from './visao-geral.service';
import { FluxoCaixaService } from './fluxo-caixa.service';
import { ResultadoService } from './resultado.service';
import { PagarReceberService } from './pagar-receber.service';
import { ClientesService } from './clientes.service';

@Module({
  imports: [AuthModule],
  controllers: [DashboardController],
  providers: [
    DashboardService,
    VisaoGeralService,
    FluxoCaixaService,
    ResultadoService,
    PagarReceberService,
    ClientesService,
  ],
})
export class DashboardModule {}
