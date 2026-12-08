import {
  Controller,
  Get,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/core/auth/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { VisaoGeralQueryDto } from './dto/visao-geral-query.dto';
import { VisaoGeralService } from './visao-geral.service';
import { FluxoCaixaService } from './fluxo-caixa.service';
import { ResultadoService } from './resultado.service';
import { FiltrosQueryDto } from './dto/filtros-query.dto';
import { PagarReceberService } from './pagar-receber.service';
import { ClientesService } from './clientes.service';
import { ClientesQueryDto } from './dto/clientes-query.dto';

@UseGuards(JwtAuthGuard)
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly visaoGeralService: VisaoGeralService,
    private readonly fluxoCaixaService: FluxoCaixaService,
    private readonly resultadoService: ResultadoService,
    private readonly pagarReceberService: PagarReceberService,
    private readonly clientesService: ClientesService,
  ) {}

  @Get('clientes')
  clientes(@Query() query: ClientesQueryDto) {
    return this.clientesService.clientes(query);
  }

  @Get('pagar-receber')
  pagarReceber(@Query() query: FiltrosQueryDto) {
    return this.pagarReceberService.pagarReceber(query);
  }

  @Get('resultado')
  resultado(@Query() query: VisaoGeralQueryDto) {
    return this.resultadoService.resultado(query);
  }

  @Get('fluxo-caixa')
  fluxoCaixa(@Query() query: FiltrosQueryDto) {
    return this.fluxoCaixaService.fluxoCaixa(query);
  }

  @Get('visao-geral')
  visaoGeral(@Query() query: VisaoGeralQueryDto) {
    return this.visaoGeralService.visaoGeral(query);
  }

  @Get()
  cards(@Query() query: DashboardQueryDto) {
    return this.dashboardService.cardsDashboards(query.mes);
  }

  @Get('contas-status')
  contasStatus(@Query() query: DashboardQueryDto) {
    return this.dashboardService.contasStatus(query.mes);
  }

  @Get('evolucao-saldo')
  evolucaoSaldo(@Query() query: DashboardQueryDto) {
    return this.dashboardService.evolucaoSaldo(query.mes);
  }
}
