import { Empresa } from '@/modules/cadastros/empresa/empresa.entity';
import 'reflect-metadata';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { User } from '@/core/users/entities/user.entity';
import { Cliente } from '@/modules/cadastros/cliente/entities/cliente.entity';
import { ContaBancaria } from '@/modules/financeiro/conta-bancaria/entities/conta-bancaria.entity';
import { CentroDeCusto } from '@/modules/financeiro/centro-de-custo/entities/centro-de-custo.entity';
import { FormasRecebimento } from '@/modules/financeiro/formas-recebimento/entities/formas-recebimento.entity';
import { PlanoDeConta } from '@/modules/financeiro/plano-de-contas/entities/plano-de-conta.entity';
import { Conta } from '@/modules/financeiro/operacoes/entities/conta.entity';
import { Liquidacao } from '@/modules/financeiro/operacoes/entities/liquidacao.entity';
import { Movimento } from '@/modules/financeiro/operacoes/entities/movimento.entity';

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_DATABASE_HOST ?? 'db',
  port: Number(process.env.DB_DATABASE_PORT ?? 5432),
  username: process.env.DB_DATABASE_USERNAME,
  password: process.env.DB_DATABASE_PASSWORD,
  database: process.env.DB_DATABASE_DATABASE ?? 'financeiro',
  entities: [
    User,
    Cliente,
    Empresa,

    ContaBancaria,
    CentroDeCusto,
    FormasRecebimento,
    PlanoDeConta,
    Conta,
    Liquidacao,
    Movimento,
  ],
  migrations: [join(__dirname, 'migrations', '*.js')],
  migrationsTableName: 'implantacao_migrations',
  synchronize: false,
  logging: false,
});
