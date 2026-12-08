import { IsIn, IsOptional } from 'class-validator';
import { FiltrosQueryDto } from './filtros-query.dto';

export const COMPARACOES = ['nenhuma', 'anterior', 'ano-anterior'] as const;
export type Comparacao = (typeof COMPARACOES)[number];

export class VisaoGeralQueryDto extends FiltrosQueryDto {
  @IsOptional() @IsIn(COMPARACOES) comparar?: Comparacao;
}
