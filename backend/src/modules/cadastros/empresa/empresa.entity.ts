import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '@/core/users/entities/user.entity';

@Entity()
@Check('empresa_cadastro_unico', '"id" = 1')
export class Empresa {
  @PrimaryColumn({ type: 'integer' })
  id!: number;

  @Column({ length: 150 })
  razaoSocial!: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  nomeFantasia!: string | null;

  @Column({ length: 14 })
  cnpj!: string;

  @Column({ length: 150 })
  logradouro!: string;

  @Column({ length: 20 })
  numero!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  complemento!: string | null;

  @Column({ length: 100 })
  bairro!: string;

  @Column({ length: 100 })
  municipio!: string;

  @Column({ length: 2 })
  uf!: string;

  @Column({ length: 8 })
  cep!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 11, nullable: true })
  telefone!: string | null;

  @Column()
  criadoPorId!: number;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({
    name: 'criadoPorId',
    foreignKeyConstraintName: 'empresa_criador_fk',
  })
  criadoPor!: User;

  @Column()
  alteradoPorId!: number;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({
    name: 'alteradoPorId',
    foreignKeyConstraintName: 'empresa_editor_fk',
  })
  alteradoPor!: User;

  @CreateDateColumn()
  criadoEm!: Date;

  @UpdateDateColumn()
  alteradoEm!: Date;
}
