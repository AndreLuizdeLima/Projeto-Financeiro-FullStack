import { BadRequestException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { PlanoDeConta } from '../plano-de-contas/entities/plano-de-conta.entity';
import { CentroDeCusto } from '../centro-de-custo/entities/centro-de-custo.entity';
import { NaturezaConta } from '../plano-de-contas/dto/natureza-da-conta';

type Preferencias = {
  planoReceberPadraoId?: number | null;
  planoPagarPadraoId?: number | null;
  centroDeCustoPadraoId?: number | null;
};

export async function validarPreferenciasFinanceiras(
  m: EntityManager,
  dto: Preferencias,
) {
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
