import {
  Body,
  Controller,
  Get,
  Put,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '@/core/auth/guards/jwt-auth.guard';
import { Empresa } from './empresa.entity';
import { EmpresaDto } from './empresa.dto';

@Controller('empresa')
@UseGuards(JwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class EmpresaController {
  constructor(
    @InjectRepository(Empresa) private readonly empresas: Repository<Empresa>,
  ) {}

  @Get()
  async consultar() {
    // O Nest emite um corpo vazio quando o handler retorna null diretamente.
    return { empresa: await this.empresas.findOneBy({ id: 1 }) };
  }

  @Put()
  async salvar(@Body() dto: EmpresaDto, @Req() request: AuthenticatedRequest) {
    const autor = request.user!.sub;
    await this.empresas
      .createQueryBuilder()
      .insert()
      .values({
        ...dto,
        id: 1,
        nomeFantasia: dto.nomeFantasia || null,
        complemento: dto.complemento || null,
        email: dto.email ?? null,
        telefone: dto.telefone ?? null,
        criadoPorId: autor,
        alteradoPorId: autor,
      })
      .orUpdate(
        [
          'razaoSocial',
          'nomeFantasia',
          'cnpj',
          'logradouro',
          'numero',
          'complemento',
          'bairro',
          'municipio',
          'uf',
          'cep',
          'email',
          'telefone',
          'alteradoPorId',
          'alteradoEm',
        ],
        ['id'],
      )
      .execute();
    return this.consultar();
  }
}
