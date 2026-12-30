import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableCheck,
  TableForeignKey,
  TableIndex,
} from "typeorm";

export class CreateFoodPairingsTable1798700000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "food_pairings",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            generationStrategy: "uuid",
            default: "uuid_generate_v4()",
          },
          {
            name: "primary_product_id",
            type: "uuid",
            isNullable: false,
          },
          {
            name: "paired_product_id",
            type: "uuid",
            isNullable: false,
          },
          {
            name: "pairing_category",
            type: "varchar",
            length: "60",
            isNullable: false,
            default: "'complement'",
          },
          {
            name: "reason",
            type: "text",
            isNullable: false,
          },
          {
            name: "priority",
            type: "int",
            isNullable: false,
            default: 0,
          },
          {
            name: "is_active",
            type: "boolean",
            isNullable: false,
            default: true,
          },
          {
            name: "created_by",
            type: "uuid",
            isNullable: true,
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
      "food_pairings",
      new TableIndex({
        name: "uq_food_pairings_primary_paired",
        columnNames: ["primary_product_id", "paired_product_id"],
        isUnique: true,
      }),
    );

    await queryRunner.createIndex(
      "food_pairings",
      new TableIndex({
        name: "idx_food_pairings_primary_active",
        columnNames: ["primary_product_id", "is_active", "priority"],
      }),
    );

    await queryRunner.createCheckConstraint(
      "food_pairings",
      new TableCheck({
        name: "chk_food_pairings_no_self_pair",
        expression: '"primary_product_id" <> "paired_product_id"',
      }),
    );

    await queryRunner.createForeignKey(
      "food_pairings",
      new TableForeignKey({
        columnNames: ["primary_product_id"],
        referencedTableName: "products",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      }),
    );

    await queryRunner.createForeignKey(
      "food_pairings",
      new TableForeignKey({
        columnNames: ["paired_product_id"],
        referencedTableName: "products",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      }),
    );

    await queryRunner.createForeignKey(
      "food_pairings",
      new TableForeignKey({
        columnNames: ["created_by"],
        referencedTableName: "users",
        referencedColumnNames: ["id"],
        onDelete: "SET NULL",
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("food_pairings", true);
  }
}
