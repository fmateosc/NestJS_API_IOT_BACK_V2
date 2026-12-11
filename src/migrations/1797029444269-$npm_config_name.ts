import { MigrationInterface, QueryRunner } from "typeorm";

export class  $npmConfigName1797029444269 implements MigrationInterface {
    name = ' $npmConfigName1797029444269'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "general_settings_app" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "updated_at" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "timezone" character varying(100) NOT NULL DEFAULT 'Atlantic/Canary', "logo" character varying(100) NOT NULL DEFAULT 'sin-imagen.png', "favicon" character varying(100) NOT NULL DEFAULT 'sin-imagen.png', "applicationName" character varying(50) NOT NULL DEFAULT 'IOT CLOUD', "siteDescription" character varying(255), "keywords" character varying(255), "copyright" character varying(100), "facebookUrl" character varying(100), "twitterUrl" character varying(100), "youtubeUrl" character varying(100), "contactAddress" character varying(150), "contactEmail" character varying(100), "phone" character varying(16), CONSTRAINT "PK_19ab86d935f6cfd69dc31dbcc56" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "general_settings_app"`);
    }

}
