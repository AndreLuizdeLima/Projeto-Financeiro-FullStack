import { SaldosService } from '@/modules/financeiro/operacoes/saldos.service';
import { FiltroFinanceiroDto } from '@/modules/financeiro/operacoes/dto/filtro-financeiro.dto';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import { ContaBancariaService } from './conta-bancaria.service';
import { CreateContaBancariaDto } from './dto/create-conta-bancaria.dto';
import { UpdateContaBancariaDto } from './dto/update-conta-bancaria.dto';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '@/core/auth/guards/jwt-auth.guard';
import { PaginationQueryDto } from '@/shared/dto/pagination-query.dto';

@UseGuards(JwtAuthGuard)
@Controller('conta-bancaria')
export class ContaBancariaController {
  constructor(
    private readonly contaBancariaService: ContaBancariaService,
    private readonly saldosService: SaldosService,
  ) {}

  @Post()
  create(
    @Body() createContaBancariaDto: CreateContaBancariaDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.contaBancariaService.create(
      createContaBancariaDto,
      request.user!.sub,
    );
  }

  @Get()
  findAll(
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    pagination: PaginationQueryDto,
  ) {
    return this.contaBancariaService.findAll(pagination);
  }

  @Get('saldos')
  saldos(
    @Query(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    dto: FiltroFinanceiroDto,
  ) {
    return this.saldosService.saldos(dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contaBancariaService.findOne(Number(id));
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateContaBancariaDto: UpdateContaBancariaDto,
  ) {
    return this.contaBancariaService.update(Number(id), updateContaBancariaDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contaBancariaService.remove(Number(id));
  }
}
