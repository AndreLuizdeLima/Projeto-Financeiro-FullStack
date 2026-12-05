import {
  Controller,
  Get,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { VisaoGeralQueryDto } from './dto/visao-geral-query.dto';
import { VisaoGeralService } from './visao-geral.service';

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
  ) {}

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
