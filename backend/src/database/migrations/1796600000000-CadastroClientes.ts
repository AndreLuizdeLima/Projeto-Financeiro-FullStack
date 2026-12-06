import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Enriquece o cadastro de clientes e fornecedores: tipo, CPF ou CNPJ único,
 * contato, dados de pagamento e padrões de lançamento. Os cadastros existentes
 * passam a ser "AMBOS" e o CNPJ vira "documento", só com números.
 */
export class CadastroClientes1796600000000 implements MigrationInterface {
  name = 'CadastroClientes1796600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "cliente" SET "cnpj" = regexp_replace("cnpj", '\\D', '', 'g')`,
    );
    const invalidos = (await queryRunner.query(
      `SELECT id FROM "cliente" WHERE length("cnpj") NOT IN (11, 14) ORDER BY id`,
    )) as { id: number }[];
    if (invalidos.length)
      throw new Error(
        `Cadastros com documento fora do formato de CPF ou CNPJ (ids ${invalidos.map((c) => c.id).join(', ')}). Corrija antes de implantar.`,
      );
    const duplicados = (await queryRunner.query(
      `SELECT "cnpj" FROM "cliente" GROUP BY "cnpj" HAVING COUNT(*) > 1`,
    )) as { cnpj: string }[];
    if (duplicados.length)
      throw new Error(
        `Há ${duplicados.length} documento(s) repetido(s) no cadastro de clientes. Unifique os cadastros antes de implantar.`,
      );

    await queryRunner.query(
      `CREATE TYPE "public"."cliente_tipo_enum" AS ENUM('CLIENTE', 'FORNECEDOR', 'AMBOS')`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" ADD "tipo" "public"."cliente_tipo_enum" NOT NULL DEFAULT 'AMBOS'`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" RENAME COLUMN "cnpj" TO "documento"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" ALTER COLUMN "documento" TYPE character varying(14)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "cliente_documento_unico" ON "cliente" ("documento")`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente"
         ADD "email" character varying(255),
         ADD "telefone" character varying(20),
         ADD "chavePix" character varying(77),
         ADD "banco" character varying(100),
         ADD "agencia" character varying(10),
         ADD "contaBancaria" character varying(20),
         ADD "planoReceberPadraoId" integer,
         ADD "planoPagarPadraoId" integer,
         ADD "centroDeCustoPadraoId" integer,
         ADD "prazoPadraoDias" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" ADD CONSTRAINT "FK_cliente_plano_receber_padrao" FOREIGN KEY ("planoReceberPadraoId") REFERENCES "plano_de_conta"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" ADD CONSTRAINT "FK_cliente_plano_pagar_padrao" FOREIGN KEY ("planoPagarPadraoId") REFERENCES "plano_de_conta"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" ADD CONSTRAINT "FK_cliente_centro_padrao" FOREIGN KEY ("centroDeCustoPadraoId") REFERENCES "centro_de_custo"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cliente" DROP CONSTRAINT "FK_cliente_centro_padrao"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" DROP CONSTRAINT "FK_cliente_plano_pagar_padrao"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" DROP CONSTRAINT "FK_cliente_plano_receber_padrao"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente"
         DROP COLUMN "prazoPadraoDias",
         DROP COLUMN "centroDeCustoPadraoId",
         DROP COLUMN "planoPagarPadraoId",
         DROP COLUMN "planoReceberPadraoId",
         DROP COLUMN "contaBancaria",
         DROP COLUMN "agencia",
         DROP COLUMN "banco",
         DROP COLUMN "chavePix",
         DROP COLUMN "telefone",
         DROP COLUMN "email"`,
    );
    await queryRunner.query(`DROP INDEX "public"."cliente_documento_unico"`);
    await queryRunner.query(
      `ALTER TABLE "cliente" ALTER COLUMN "documento" TYPE character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "cliente" RENAME COLUMN "documento" TO "cnpj"`,
    );
    await queryRunner.query(`ALTER TABLE "cliente" DROP COLUMN "tipo"`);
    await queryRunner.query(`DROP TYPE "public"."cliente_tipo_enum"`);
  }
}
