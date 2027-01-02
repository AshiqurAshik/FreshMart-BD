import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddDiscountsAndPromoFields1798900000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      "products",
      new TableColumn({
        name: "discount_percentage",
        type: "numeric",
        precision: 5,
        scale: 2,
        isNullable: false,
        default: 0,
      }),
    );

    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "chk_products_discount_percentage_range" CHECK ("discount_percentage" >= 0 AND "discount_percentage" <= 100)`,
    );

    await queryRunner.addColumns("orders", [
      new TableColumn({
        name: "product_discount_amount",
        type: "numeric",
        precision: 12,
        scale: 2,
        isNullable: false,
        default: 0,
      }),
      new TableColumn({
        name: "promo_code",
        type: "varchar",
        length: "50",
        isNullable: true,
      }),
      new TableColumn({
        name: "promo_discount_amount",
        type: "numeric",
        precision: 12,
        scale: 2,
        isNullable: false,
        default: 0,
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn("orders", "promo_discount_amount");
    await queryRunner.dropColumn("orders", "promo_code");
    await queryRunner.dropColumn("orders", "product_discount_amount");

    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "chk_products_discount_percentage_range"`,
    );
    await queryRunner.dropColumn("products", "discount_percentage");
  }
}
