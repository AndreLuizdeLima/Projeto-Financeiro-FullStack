import { IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { DashboardQueryDto } from './dashboard-query.dto';

/** Mês de referência e filtros globais do dashboard. */
export class FiltrosQueryDto extends DashboardQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) contaBancariaId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) centroDeCustoId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) planoDeContaId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) clienteId?: number;
}
