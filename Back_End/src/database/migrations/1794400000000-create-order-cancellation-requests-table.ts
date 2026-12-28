import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from "typeorm";

export class CreateOrderCancellationRequestsTable1794400000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      "orders",
      new TableColumn({
        name: "stock_restored",
        type: "boolean",
        isNullable: false,
        default: false,
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: "order_cancellation_requests",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            generationStrategy: "uuid",
            default: "uuid_generate_v4()",
          },
          {
            name: "order_id",
            type: "uuid",
            isNullable: false,
          },
          {
            name: "user_id",
            type: "uuid",
            isNullable: false,
          },
          {
            name: "reason",
            type: "text",
            isNullable: false,
          },
          {
            name: "previous_order_status",
            type: "varchar",
            length: "30",
            isNullable: false,
          },
          {
            name: "status",
            type: "varchar",
            length: "20",
            isNullable: false,
            default: "'pending'",
          },
          {
            name: "rejection_reason",
            type: "text",
            isNullable: true,
          },
          {
            name: "reviewed_by",
            type: "uuid",
            isNullable: true,
          },
          {
            name: "reviewed_at",
            type: "timestamptz",
            isNullable: true,
          },
          {
            name: "stock_restored",
            type: "boolean",
            isNullable: false,
            default: false,
          },
          {
            name: "created_at",
            type: "timestamptz",
            isNullable: false,
            default: "CURRENT_TIMESTAMP",
          },
          {
            name: "updated_at",
            type: "timestamptz",
            isNullable: false,
            default: "CURRENT_TIMESTAMP",
          },
        ],
        foreignKeys: [
          new TableForeignKey({
            name: "FK_order_cancellation_requests_order",
            columnNames: ["order_id"],
            referencedTableName: "orders",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
          }),
          new TableForeignKey({
            name: "FK_order_cancellation_requests_user",
            columnNames: ["user_id"],
            referencedTableName: "users",
            referencedColumnNames: ["id"],
            onDelete: "RESTRICT",
          }),
          new TableForeignKey({
            name: "FK_order_cancellation_requests_reviewer",
            columnNames: ["reviewed_by"],
            referencedTableName: "users",
            referencedColumnNames: ["id"],
            onDelete: "SET NULL",
          }),
        ],
      }),
    );

    await queryRunner.createIndex(
      "order_cancellation_requests",
      new TableIndex({
        name: "IDX_order_cancellation_requests_status",
        columnNames: ["status"],
      }),
    );

    await queryRunner.createIndex(
      "order_cancellation_requests",
      new TableIndex({
        name: "IDX_order_cancellation_requests_order_id",
        columnNames: ["order_id"],
      }),
    );

    // Prevent concurrent duplicate pending requests for the same order
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_order_cancellation_requests_pending_order" ON "order_cancellation_requests" ("order_id") WHERE "status" = 'pending'`,
    );

    // Ensure status values remain within allowed domain
    await queryRunner.query(
      `ALTER TABLE "order_cancellation_requests" ADD CONSTRAINT "CHK_order_cancellation_requests_status" CHECK ("status" IN ('pending', 'approved', 'rejected'))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("order_cancellation_requests", true);
    await queryRunner.dropColumn("orders", "stock_restored");
  }
}
