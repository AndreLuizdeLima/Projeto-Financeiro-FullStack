import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Req,
  ValidationPipe,
  UsePipes,
  ParseIntPipe,
} from '@nestjs/common';
import { ClienteService } from './cliente.service';
import { CriarPessoaDto, AtualizarPessoaDto } from './dto/pessoa.dto';
import { JwtAuthGuard } from '@/core/auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '@/core/auth/guards/jwt-auth.guard';
import { PaginationQueryDto } from '@/shared/dto/pagination-query.dto';
@UseGuards(JwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
@Controller('pessoas')
export class PessoasController {
  constructor(private readonly clienteService: ClienteService) {}

  @Post()
  create(
    @Body() createClienteDto: CriarPessoaDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.clienteService.create(createClienteDto, request.user!.sub);
  }

  @Get()
  findAll(@Query() pagination: PaginationQueryDto) {
    return this.clienteService.findAll(pagination);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clienteService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateClienteDto: AtualizarPessoaDto,
  ) {
    return this.clienteService.update(id, updateClienteDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.clienteService.remove(id);
  }
}
