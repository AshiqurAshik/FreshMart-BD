import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
} from "class-validator";
import { IsValidProductImageUrl } from "../../../common/validators/image-url.validator";

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @IsValidProductImageUrl()
  image_url?: string | null;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @IsValidProductImageUrl()
  image_url?: string | null;
}
