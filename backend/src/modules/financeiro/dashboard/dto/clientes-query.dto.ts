import { IsIn, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { FiltrosQueryDto } from './filtros-query.dto';
import { PERIODOS_CLIENTES, type PeriodoClientes } from '../clientes.calculos';

export class ClientesQueryDto extends FiltrosQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsIn(PERIODOS_CLIENTES, { message: 'periodo deve ser 1, 3, 6 ou 12.' })
  periodo?: PeriodoClientes;
}
