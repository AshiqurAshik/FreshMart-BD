import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from "typeorm";

export class CreateShoppingListsTables1798600000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "shopping_lists",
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
          },
          {
            name: "name",
            type: "varchar",
            length: "120",
            isNullable: false,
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
      "shopping_lists",
      new TableIndex({
        name: "idx_shopping_lists_user_id",
        columnNames: ["user_id"],
      }),
    );

    await queryRunner.createForeignKey(
      "shopping_lists",
      new TableForeignKey({
        columnNames: ["user_id"],
        referencedTableName: "users",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: "shopping_list_items",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            generationStrategy: "uuid",
            default: "uuid_generate_v4()",
          },
          {
            name: "shopping_list_id",
            type: "uuid",
            isNullable: false,
          },
          {
            name: "product_id",
            type: "uuid",
            isNullable: true,
          },
          {
            name: "item_name",
            type: "varchar",
            length: "180",
            isNullable: false,
          },
          {
            name: "quantity",
            type: "numeric",
            precision: 10,
            scale: 2,
            default: 1,
          },
          {
            name: "unit",
            type: "varchar",
            length: "40",
            isNullable: true,
          },
          {
            name: "is_completed",
            type: "boolean",
            default: false,
          },
          {
            name: "notes",
            type: "text",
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
      "shopping_list_items",
      new TableIndex({
        name: "idx_shopping_list_items_list_id",
        columnNames: ["shopping_list_id"],
      }),
    );

    await queryRunner.createIndex(
      "shopping_list_items",
      new TableIndex({
        name: "idx_shopping_list_items_product_id",
        columnNames: ["product_id"],
      }),
    );

    await queryRunner.createForeignKey(
      "shopping_list_items",
      new TableForeignKey({
        columnNames: ["shopping_list_id"],
        referencedTableName: "shopping_lists",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      }),
    );

    await queryRunner.createForeignKey(
      "shopping_list_items",
      new TableForeignKey({
        columnNames: ["product_id"],
        referencedTableName: "products",
        referencedColumnNames: ["id"],
        onDelete: "SET NULL",
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("shopping_list_items", true);
    await queryRunner.dropTable("shopping_lists", true);
  }
}
