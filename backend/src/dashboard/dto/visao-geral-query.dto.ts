import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { DashboardQueryDto } from './dashboard-query.dto';

export const COMPARACOES = ['nenhuma', 'anterior', 'ano-anterior'] as const;
export type Comparacao = (typeof COMPARACOES)[number];

export class VisaoGeralQueryDto extends DashboardQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) contaBancariaId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) centroDeCustoId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) planoDeContaId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) clienteId?: number;
  @IsOptional() @IsIn(COMPARACOES) comparar?: Comparacao;
}
