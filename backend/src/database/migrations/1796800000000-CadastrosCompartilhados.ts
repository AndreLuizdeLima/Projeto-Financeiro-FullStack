import { MigrationInterface, QueryRunner } from 'typeorm';

export class CadastrosCompartilhados1796800000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // A implantação inicial usava cnpj. Instalações com synchronize já usam documento.
    if (!(await queryRunner.hasColumn('cliente', 'documento'))) {
      await queryRunner.query(
        'ALTER TABLE "cliente" RENAME COLUMN "cnpj" TO "documento"',
      );
    }

    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM "cliente"
          GROUP BY regexp_replace("documento", '[^0-9]', '', 'g')
          HAVING count(*) > 1
        ) THEN
          RAISE EXCEPTION 'CPF/CNPJ duplicado após normalização. Revise o cadastro antes de migrar.';
        END IF;
      END $$;
      UPDATE "cliente"
      SET "documento" = regexp_replace("documento", '[^0-9]', '', 'g')
      WHERE "documento" ~ '[^0-9]';
      ALTER TABLE "cliente" ALTER COLUMN "documento" TYPE varchar(14);
      CREATE UNIQUE INDEX IF NOT EXISTS "cliente_documento_unico" ON "cliente" ("documento");
    `);

    if (!(await queryRunner.hasColumn('cliente', 'tipo'))) {
      await queryRunner.query(`
        CREATE TYPE "cliente_tipo_enum" AS ENUM ('CLIENTE', 'FORNECEDOR', 'AMBOS');
        ALTER TABLE "cliente" ADD COLUMN "tipo" "cliente_tipo_enum" DEFAULT 'AMBOS';
      `);
    }
    await queryRunner.query(`
      ALTER TABLE "cliente"
        ALTER COLUMN "tipo" DROP NOT NULL,
        ADD COLUMN IF NOT EXISTS "email" varchar(255),
        ADD COLUMN IF NOT EXISTS "telefone" varchar(20),
        ADD COLUMN IF NOT EXISTS "chavePix" varchar(77),
        ADD COLUMN IF NOT EXISTS "banco" varchar(100),
        ADD COLUMN IF NOT EXISTS "agencia" varchar(10),
        ADD COLUMN IF NOT EXISTS "contaBancaria" varchar(20),
        ADD COLUMN IF NOT EXISTS "planoReceberPadraoId" integer,
        ADD COLUMN IF NOT EXISTS "planoPagarPadraoId" integer,
        ADD COLUMN IF NOT EXISTS "centroDeCustoPadraoId" integer,
        ADD COLUMN IF NOT EXISTS "prazoPadraoDias" integer;
    `);

    const cliente = await queryRunner.getTable('cliente');
    for (const [name, column, table] of [
      [
        'FK_cliente_plano_receber_padrao',
        'planoReceberPadraoId',
        'plano_de_conta',
      ],
      ['FK_cliente_plano_pagar_padrao', 'planoPagarPadraoId', 'plano_de_conta'],
      ['FK_cliente_centro_padrao', 'centroDeCustoPadraoId', 'centro_de_custo'],
    ]) {
      if (cliente?.foreignKeys.some((fk) => fk.columnNames.includes(column)))
        continue;
      await queryRunner.query(`ALTER TABLE "cliente" ADD CONSTRAINT "${name}"
        FOREIGN KEY ("${column}") REFERENCES "${table}"("id") ON DELETE RESTRICT`);
    }

    await queryRunner.query(`
      CREATE TABLE "empresa" (
        "id" integer PRIMARY KEY,
        "razaoSocial" varchar(150) NOT NULL,
        "nomeFantasia" varchar(150),
        "cnpj" varchar(14) NOT NULL,
        "logradouro" varchar(150) NOT NULL,
        "numero" varchar(20) NOT NULL,
        "complemento" varchar(100),
        "bairro" varchar(100) NOT NULL,
        "municipio" varchar(100) NOT NULL,
        "uf" varchar(2) NOT NULL,
        "cep" varchar(8) NOT NULL,
        "email" varchar(255),
        "telefone" varchar(11),
        "criadoPorId" integer NOT NULL,
        "alteradoPorId" integer NOT NULL,
        "criadoEm" timestamp NOT NULL DEFAULT now(),
        "alteradoEm" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "empresa_cadastro_unico" CHECK ("id" = 1),
        CONSTRAINT "empresa_criador_fk" FOREIGN KEY ("criadoPorId") REFERENCES "user"("id"),
        CONSTRAINT "empresa_editor_fk" FOREIGN KEY ("alteradoPorId") REFERENCES "user"("id")
      );
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM "cliente" WHERE "tipo" IS NULL)
          OR EXISTS (SELECT 1 FROM "empresa") THEN
          RAISE EXCEPTION 'Exporte e preserve os dados de Configurações antes de reverter.';
        END IF;
      END $$;
      ALTER TABLE "cliente" ALTER COLUMN "tipo" SET NOT NULL;
      DROP TABLE "empresa";
    `);
  }
}
