import { IsInt, IsNotEmpty, IsUUID, Min } from "class-validator";

export class AddToCartDto {
  @IsUUID()
  @IsNotEmpty()
  product_id!: string;

  @IsInt()
  @Min(1, { message: "Quantity must be greater than zero" })
  quantity!: number;
}

export class UpdateCartDto {
  @IsInt()
  @Min(1, { message: "Quantity must be greater than zero" })
  quantity!: number;
}
