import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
} from "typeorm";

export class AddBanFieldsToUser1794500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columnsToAdd = [
      new TableColumn({
        name: "ban_reason",
        type: "varchar",
        length: "100",
        isNullable: true,
      }),
      new TableColumn({
        name: "ban_details",
        type: "text",
        isNullable: true,
      }),
      new TableColumn({
        name: "banned_by",
        type: "uuid",
        isNullable: true,
      }),
      new TableColumn({
        name: "banned_at",
        type: "timestamptz",
        isNullable: true,
      }),
    ];

    for (const column of columnsToAdd) {
      const exists = await queryRunner.hasColumn("users", column.name);
      if (!exists) {
        await queryRunner.addColumn("users", column);
      }
    }

    const table = await queryRunner.getTable("users");
    const hasForeignKey = table?.foreignKeys.some((fk) =>
      fk.columnNames.includes("banned_by"),
    );

    if (!hasForeignKey) {
      await queryRunner.createForeignKey(
        "users",
        new TableForeignKey({
          name: "FK_users_banned_by_users_id",
          columnNames: ["banned_by"],
          referencedTableName: "users",
          referencedColumnNames: ["id"],
          onDelete: "SET NULL",
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable("users");
    const foreignKey = table?.foreignKeys.find(
      (fk) =>
        fk.name === "FK_users_banned_by_users_id" ||
        fk.columnNames.includes("banned_by"),
    );

    if (foreignKey) {
      await queryRunner.dropForeignKey("users", foreignKey);
    }

    for (const columnName of [
      "banned_at",
      "banned_by",
      "ban_details",
      "ban_reason",
    ]) {
      const exists = await queryRunner.hasColumn("users", columnName);
      if (exists) {
        await queryRunner.dropColumn("users", columnName);
      }
    }
  }
}
