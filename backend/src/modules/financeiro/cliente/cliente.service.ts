import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Cliente } from './entities/cliente.entity';
import { Not, Repository } from 'typeorm';
import { User } from '@/core/users/entities/user.entity';
import { PaginationQueryDto } from '@/shared/dto/pagination-query.dto';
import { PlanoDeConta } from '@/modules/financeiro/plano-de-contas/entities/plano-de-conta.entity';
import { CentroDeCusto } from '@/modules/financeiro/centro-de-custo/entities/centro-de-custo.entity';
import { NaturezaConta } from '@/modules/financeiro/plano-de-contas/dto/natureza-da-conta';

const DOCUMENTO_DUPLICADO = 'Já existe um cadastro com este CPF ou CNPJ.';

function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error))
    return undefined;
  const { code } = error;
  return typeof code === 'string' ? code : undefined;
}

/** Campos públicos do cadastro, sem o usuário criador. */
const publico = (c: Cliente) => ({
  id: c.id,
  tipo: c.tipo,
  documento: c.documento,
  razaoSocial: c.razaoSocial,
  nomeFantasia: c.nomeFantasia,
  isActive: c.isActive,
  email: c.email ?? null,
  telefone: c.telefone ?? null,
  chavePix: c.chavePix ?? null,
  banco: c.banco ?? null,
  agencia: c.agencia ?? null,
  contaBancaria: c.contaBancaria ?? null,
  planoReceberPadraoId: c.planoReceberPadraoId ?? null,
  planoPagarPadraoId: c.planoPagarPadraoId ?? null,
  centroDeCustoPadraoId: c.centroDeCustoPadraoId ?? null,
  prazoPadraoDias: c.prazoPadraoDias ?? null,
});

@Injectable()
export class ClienteService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createClienteDto: CreateClienteDto, criadoPorId: number) {
    const user = await this.userRepository.findOne({
      where: { id: criadoPorId },
      select: { id: true },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário autenticado não encontrado.');
    }

    await this.validarDocumentoUnico(createClienteDto.documento);
    await this.validarPadroes(createClienteDto);

    const cliente = this.clienteRepository.create({
      ...createClienteDto,
      criadoPor: { id: user.id },
      isActive: true,
    });

    return publico(await this.salvar(cliente));
  }

  async findAll({ page, limit }: PaginationQueryDto) {
    const [data, total] = await this.clienteRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { id: 'DESC' },
    });

    return {
      data: data.map(publico),
      meta: {
        page,
        total,
        hasNextPage: page * limit < total,
      },
    };
  }

  async findOne(id: number) {
    const clienteData = await this.clienteRepository.findOne({ where: { id } });
    if (!clienteData) {
      throw new NotFoundException('Cliente não encontrado.');
    }
    return publico(clienteData);
  }

  async update(id: number, updateClienteDto: UpdateClienteDto) {
    const cliente = await this.clienteRepository.preload({
      id,
      ...updateClienteDto,
    });

    if (!cliente) {
      throw new NotFoundException('Cliente não encontrado.');
    }

    if (updateClienteDto.documento !== undefined)
      await this.validarDocumentoUnico(updateClienteDto.documento, id);
    await this.validarPadroes(updateClienteDto);

    return publico(await this.salvar(cliente));
  }

  async remove(id: number) {
    const cliente = await this.clienteRepository.preload({
      id,
      ...{
        isActive: false,
      },
    });

    if (!cliente) {
      throw new NotFoundException('Cliente não encontrado.');
    }

    return publico(await this.clienteRepository.save(cliente));
  }

  private async salvar(cliente: Cliente) {
    try {
      return await this.clienteRepository.save(cliente);
    } catch (error) {
      // Corrida entre duas gravações do mesmo documento: o índice único decide.
      if (getErrorCode(error) === '23505')
        throw new ConflictException(DOCUMENTO_DUPLICADO);
      throw error;
    }
  }

  private async validarDocumentoUnico(documento: string, id?: number) {
    const existente = await this.clienteRepository.findOne({
      where: id === undefined ? { documento } : { documento, id: Not(id) },
      select: { id: true },
    });
    if (existente) throw new ConflictException(DOCUMENTO_DUPLICADO);
  }

  /** Planos padrão devem ser analíticos e ativos; o centro padrão, ativo. */
  private async validarPadroes(dto: UpdateClienteDto) {
    const m = this.clienteRepository.manager;
    for (const [id, nome] of [
      [dto.planoReceberPadraoId, 'Plano padrão para contas a receber'],
      [dto.planoPagarPadraoId, 'Plano padrão para contas a pagar'],
    ] as const) {
      if (id == null) continue;
      const plano = await m.findOne(PlanoDeConta, { where: { id } });
      if (!plano || !plano.isActive)
        throw new BadRequestException(`${nome} inexistente ou inativo.`);
      if (plano.natureza !== NaturezaConta.ANALITICA)
        throw new BadRequestException(`${nome} deve ser analítico.`);
    }
    if (dto.centroDeCustoPadraoId != null) {
      const centro = await m.findOne(CentroDeCusto, {
        where: { id: dto.centroDeCustoPadraoId },
      });
      if (!centro || !centro.isActive)
        throw new BadRequestException(
          'Centro de custo padrão inexistente ou inativo.',
        );
    }
  }
}
