import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddIsVipToUser1794600000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const exists = await queryRunner.hasColumn("users", "is_vip");

    if (!exists) {
      await queryRunner.addColumn(
        "users",
        new TableColumn({
          name: "is_vip",
          type: "boolean",
          isNullable: false,
          default: false,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const exists = await queryRunner.hasColumn("users", "is_vip");

    if (exists) {
      await queryRunner.dropColumn("users", "is_vip");
    }
  }
}
