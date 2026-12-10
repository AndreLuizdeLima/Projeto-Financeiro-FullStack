import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { TipoCliente } from '../cliente.enums';
import { IsDocumento, limparDocumento } from '../validators/documento';

/** Texto opcional: espaços nas pontas são removidos e vazio vira nulo. */
const textoOpcional = () =>
  Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const texto = value.trim();
    return texto === '' ? null : texto;
  });

export class CreateClienteDto {
  @IsEnum(TipoCliente, {
    message: 'tipo deve ser CLIENTE, FORNECEDOR ou AMBOS.',
  })
  tipo!: TipoCliente;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? limparDocumento(value) : value,
  )
  @IsDocumento()
  documento!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Informe o nome completo ou a razão social.' })
  @IsNotEmpty({ message: 'Informe o nome completo ou a razão social.' })
  @MaxLength(100, { message: 'Use até 100 caracteres.' })
  razaoSocial!: string;

  @IsString({ message: 'Informe o nome fantasia.' })
  @IsNotEmpty({ message: 'Informe o nome fantasia.' })
  @MaxLength(100, { message: 'Use até 100 caracteres.' })
  nomeFantasia!: string;

  @IsOptional()
  @textoOpcional()
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  @MaxLength(255)
  email?: string | null;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? limparDocumento(value) || null : value,
  )
  @Matches(/^\d{10,11}$/, {
    message: 'Informe o telefone com DDD, com 10 ou 11 dígitos.',
  })
  telefone?: string | null;

  @IsOptional()
  @textoOpcional()
  @IsString()
  @MaxLength(77)
  chavePix?: string | null;

  @IsOptional()
  @textoOpcional()
  @IsString()
  @MaxLength(100)
  banco?: string | null;

  @IsOptional()
  @textoOpcional()
  @IsString()
  @MaxLength(10)
  agencia?: string | null;

  @IsOptional()
  @textoOpcional()
  @IsString()
  @MaxLength(20)
  contaBancaria?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  planoReceberPadraoId?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  planoPagarPadraoId?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  centroDeCustoPadraoId?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365, { message: 'O prazo padrão deve ter até 365 dias.' })
  prazoPadraoDias?: number | null;
}
