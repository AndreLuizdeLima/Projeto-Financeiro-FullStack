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
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { JwtAuthGuard } from '@/core/auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '@/core/auth/guards/jwt-auth.guard';
import { PaginationQueryDto } from '@/shared/dto/pagination-query.dto';
@UseGuards(JwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
@Controller('cliente')
export class ClienteController {
  constructor(private readonly clienteService: ClienteService) {}

  @Post()
  create(
    @Body() createClienteDto: CreateClienteDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.clienteService.create(createClienteDto, request.user!.sub);
  }

  @Get()
  findAll(@Query() pagination: PaginationQueryDto) {
    return this.clienteService.findAll(pagination, true);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clienteService.findOne(id, true);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateClienteDto: UpdateClienteDto,
  ) {
    return this.clienteService.update(id, updateClienteDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.clienteService.remove(id);
  }
}
