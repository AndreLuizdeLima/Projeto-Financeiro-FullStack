import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsDocumento, limparDocumento } from '../cliente/validators/documento';

const texto = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

const digitos = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? limparDocumento(value) : value,
  );

export class EmpresaDto {
  @texto()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  razaoSocial!: string;

  @IsOptional()
  @texto()
  @IsString()
  @MaxLength(150)
  nomeFantasia?: string | null;

  @digitos()
  @Matches(/^\d{14}$/)
  @IsDocumento({ message: 'Informe um CNPJ válido.' })
  cnpj!: string;

  @texto()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  logradouro!: string;

  @texto()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  numero!: string;

  @IsOptional()
  @texto()
  @IsString()
  @MaxLength(100)
  complemento?: string | null;

  @texto()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  bairro!: string;

  @texto()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  municipio!: string;

  @Matches(
    /^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$/,
  )
  uf!: string;

  @digitos()
  @Matches(/^\d{8}$/)
  cep!: string;

  @IsOptional()
  @texto()
  @IsEmail()
  @MaxLength(255)
  email?: string | null;

  @IsOptional()
  @digitos()
  @Matches(/^\d{10,11}$/)
  telefone?: string | null;
}
