import { Type } from "class-transformer";
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsInt,
  IsUUID,
  Min,
  Max,
  MaxLength,
} from "class-validator";
import { IsValidProductImageUrl } from "../../../common/validators/image-url.validator";

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsUUID()
  @IsNotEmpty()
  category_id!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  brand?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @IsValidProductImageUrl()
  image_url?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @IsValidProductImageUrl({
    message:
      "secondary_img_url must be a safe /images/products/<filename> path or a valid http(s) URL (Base64 and Blob URLs are not allowed).",
  })
  secondary_img_url?: string | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  discount_percentage?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock!: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  unit!: string;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @IsUUID()
  category_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  brand?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @IsValidProductImageUrl()
  image_url?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @IsValidProductImageUrl({
    message:
      "secondary_img_url must be a safe /images/products/<filename> path or a valid http(s) URL (Base64 and Blob URLs are not allowed).",
  })
  secondary_img_url?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  discount_percentage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  unit?: string;
}
