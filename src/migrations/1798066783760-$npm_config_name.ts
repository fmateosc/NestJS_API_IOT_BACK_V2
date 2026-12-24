import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1798066783760 implements MigrationInterface {
    name = ' $npmConfigName1798066783760'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."logs_level_enum" AS ENUM('debug', 'info', 'warn', 'error', 'fatal')`);
        await queryRunner.query(`CREATE TABLE "logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "updated_at" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "level" "public"."logs_level_enum" NOT NULL DEFAULT 'info', "source" character varying(50) NOT NULL, "action" character varying(100), "message" text NOT NULL, "metadata" jsonb, "userId" uuid, "username" text, "deviceId" uuid, "ip" character varying(45), "fingerprint" character varying(64), "occurrences" integer NOT NULL DEFAULT '1', CONSTRAINT "PK_fb1b805f2f7795de79fa69340ba" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_logs_fingerprint" ON "logs"  ("fingerprint") `);
        await queryRunner.query(`CREATE INDEX "IDX_logs_device_created_at" ON "logs"  ("deviceId", "created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_logs_source_created_at" ON "logs"  ("source", "created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_logs_level_created_at" ON "logs"  ("level", "created_at") `);
        await queryRunner.query(`CREATE INDEX "IDX_logs_created_at" ON "logs"  ("created_at") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_logs_created_at"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_logs_level_created_at"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_logs_source_created_at"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_logs_device_created_at"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_logs_fingerprint"`);
        await queryRunner.query(`DROP TABLE "logs"`);
        await queryRunner.query(`DROP TYPE "public"."logs_level_enum"`);
    }

}
