import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateShoppingListDto {
  @IsString()
  @IsNotEmpty({ message: "Shopping list name is required." })
  @MaxLength(120)
  name!: string;
}

export class UpdateShoppingListDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "Shopping list name cannot be empty." })
  @MaxLength(120)
  name?: string;
}

export class AddShoppingListItemDto {
  @IsOptional()
  @IsUUID("4", { message: "product_id must be a valid UUID." })
  product_id?: string | null;

  @IsString()
  @IsNotEmpty({ message: "Item name is required." })
  @MaxLength(180)
  item_name!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  quantity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  unit?: string | null;

  @IsOptional()
  @IsBoolean()
  is_completed?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class UpdateShoppingListItemDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "Item name cannot be empty." })
  @MaxLength(180)
  item_name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  quantity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  unit?: string | null;

  @IsOptional()
  @IsBoolean()
  is_completed?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class BulkAddShoppingListItemsDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => AddShoppingListItemDto)
  items!: AddShoppingListItemDto[];
}
