import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";
import { Transform, Type } from "class-transformer";

export class CreateOrderDto {
  @IsUUID()
  @IsNotEmpty()
  address_id!: string;

  @IsOptional()
  @IsString()
  recipient_name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  delivery_address?: string;

  @IsOptional()
  @IsString()
  area?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsIn(["inside_dhaka", "outside_dhaka"], {
    message: "Delivery zone must be inside_dhaka or outside_dhaka",
  })
  delivery_zone?: string;

  @IsIn(["COD", "BKASH", "NAGAD", "BANK"], {
    message: "Payment method must be COD, BKASH, NAGAD or BANK",
  })
  payment_method!: string;

  @IsOptional()
  @IsString()
  customer_note?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount_amount?: number;

  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MaxLength(50)
  promo_code?: string;
}

export class PromoCartItemDto {
  @IsUUID()
  @IsNotEmpty()
  product_id!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class ValidatePromoCodeDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString({ message: "Promo code must be a string" })
  @MaxLength(50, { message: "Promo code is too long" })
  code!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => PromoCartItemDto)
  items?: PromoCartItemDto[];
}

export class UpdateStatusDto {
  @IsIn(
    ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"],
    { message: "Invalid order status" },
  )
  order_status!: string;

  @IsOptional()
  @IsIn(["pending", "paid", "failed"], {
    message: "Invalid payment status",
  })
  payment_status?: string;
}

export class CreateCancellationRequestDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString({ message: "Cancellation reason must be a string" })
  @IsNotEmpty({ message: "Cancellation reason is required" })
  @MinLength(5, {
    message: "Cancellation reason must be at least 5 characters",
  })
  @MaxLength(1000, {
    message: "Cancellation reason cannot exceed 1000 characters",
  })
  reason!: string;
}

export class RejectCancellationRequestDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString({ message: "Rejection reason must be a string" })
  @IsNotEmpty({ message: "Rejection reason is required" })
  @MinLength(3, {
    message: "Rejection reason must be at least 3 characters",
  })
  @MaxLength(1000, {
    message: "Rejection reason cannot exceed 1000 characters",
  })
  rejection_reason!: string;
}

export class CancellationRequestQueryDto {
  @IsOptional()
  @IsIn(["all", "pending", "approved", "rejected"], {
    message: "Status filter must be all, pending, approved, or rejected",
  })
  status?: string;
}
