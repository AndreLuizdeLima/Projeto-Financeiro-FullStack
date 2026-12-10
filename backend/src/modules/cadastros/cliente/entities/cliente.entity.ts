import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { User } from '@/core/users/entities/user.entity';
import { PlanoDeConta } from '@/modules/financeiro/plano-de-contas/entities/plano-de-conta.entity';
import { CentroDeCusto } from '@/modules/financeiro/centro-de-custo/entities/centro-de-custo.entity';
import { TipoCliente } from '../cliente.enums';

@Entity()
export class Cliente {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    type: 'enum',
    enum: TipoCliente,
    nullable: true,
    default: TipoCliente.AMBOS,
  })
  tipo!: TipoCliente | null;

  @Column({ length: 100 })
  nomeFantasia!: string;

  @Column({ length: 100 })
  razaoSocial!: string;

  /** CPF (11 dígitos) ou CNPJ (14 dígitos), só números. */
  @Index('cliente_documento_unico', { unique: true })
  @Column({ length: 14 })
  documento!: string;

  @Column()
  isActive!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefone!: string | null;

  @Column({ type: 'varchar', length: 77, nullable: true })
  chavePix!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  banco!: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  agencia!: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  contaBancaria!: string | null;

  /** Plano sugerido nas contas a receber deste cadastro. */
  @Column({ type: 'int', nullable: true })
  planoReceberPadraoId!: number | null;

  @ManyToOne(() => PlanoDeConta, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'planoReceberPadraoId',
    foreignKeyConstraintName: 'FK_cliente_plano_receber_padrao',
  })
  planoReceberPadrao!: PlanoDeConta | null;

  /** Plano sugerido nas contas a pagar deste cadastro. */
  @Column({ type: 'int', nullable: true })
  planoPagarPadraoId!: number | null;

  @ManyToOne(() => PlanoDeConta, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'planoPagarPadraoId',
    foreignKeyConstraintName: 'FK_cliente_plano_pagar_padrao',
  })
  planoPagarPadrao!: PlanoDeConta | null;

  @Column({ type: 'int', nullable: true })
  centroDeCustoPadraoId!: number | null;

  @ManyToOne(() => CentroDeCusto, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'centroDeCustoPadraoId',
    foreignKeyConstraintName: 'FK_cliente_centro_padrao',
  })
  centroDeCustoPadrao!: CentroDeCusto | null;

  /** Dias entre emissão e vencimento sugeridos ao criar uma conta. */
  @Column({ type: 'int', nullable: true })
  prazoPadraoDias!: number | null;

  @ManyToOne(() => User, (user) => user.clientesCriados, {
    nullable: false,
  })
  criadoPor!: User;
}
