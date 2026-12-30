import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from "typeorm";

export class CreateCustomerAiPreferencesTable1798800000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "customer_ai_preferences",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            generationStrategy: "uuid",
            default: "uuid_generate_v4()",
          },
          {
            name: "user_id",
            type: "uuid",
            isNullable: false,
            isUnique: true,
          },
          {
            name: "personalization_enabled",
            type: "boolean",
            isNullable: false,
            default: false,
          },
          {
            name: "preferred_brands",
            type: "jsonb",
            isNullable: false,
            default: "'[]'::jsonb",
          },
          {
            name: "product_preferences",
            type: "jsonb",
            isNullable: false,
            default: "'[]'::jsonb",
          },
          {
            name: "shopping_habits",
            type: "jsonb",
            isNullable: false,
            default: "'[]'::jsonb",
          },
          {
            name: "created_at",
            type: "timestamptz",
            default: "CURRENT_TIMESTAMP",
          },
          {
            name: "updated_at",
            type: "timestamptz",
            default: "CURRENT_TIMESTAMP",
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      "customer_ai_preferences",
      new TableIndex({
        name: "idx_customer_ai_preferences_user_id",
        columnNames: ["user_id"],
        isUnique: true,
      }),
    );

    await queryRunner.createForeignKey(
      "customer_ai_preferences",
      new TableForeignKey({
        columnNames: ["user_id"],
        referencedTableName: "users",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("customer_ai_preferences", true);
  }
}
