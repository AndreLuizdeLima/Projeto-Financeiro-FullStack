import { OmitType, PartialType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { TipoCliente } from '../cliente.enums';
import { CreateClienteDto } from './create-cliente.dto';

export class CriarPessoaDto extends OmitType(CreateClienteDto, [
  'tipo',
  'nomeFantasia',
] as const) {
  @IsOptional()
  @IsEnum(TipoCliente)
  tipo?: TipoCliente | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nomeFantasia?: string | null;
}

export class AtualizarPessoaDto extends PartialType(CriarPessoaDto, {
  skipNullProperties: false,
}) {
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
