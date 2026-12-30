import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";
import { Transform, Type } from "class-transformer";

export class AiChatMessageDto {
  @IsIn(["user", "assistant"])
  role!: "user" | "assistant";

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content!: string;
}

export class AiChatContextDto {
  @IsOptional()
  @IsUUID()
  current_product_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  current_page?: string;
}

export class AiChatRequestDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(1500)
  message!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(16)
  @ValidateNested({ each: true })
  @Type(() => AiChatMessageDto)
  history?: AiChatMessageDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => AiChatContextDto)
  context?: AiChatContextDto;
}

export class BudgetItemInputDto {
  @IsUUID()
  product_id!: string;

  @IsInt()
  @Min(1)
  @Max(50)
  quantity!: number;
}

export class RecalculateBudgetDto {
  @IsNumber()
  @Min(1)
  @Max(1000000)
  budget!: number;

  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => BudgetItemInputDto)
  items!: BudgetItemInputDto[];
}

export class ConfirmCartItemDto {
  @IsUUID()
  product_id!: string;

  @IsInt()
  @Min(1)
  @Max(50)
  quantity!: number;
}

export class ConfirmCartActionDto {
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ConfirmCartItemDto)
  items!: ConfirmCartItemDto[];
}

export class UpdateAiPreferencesDto {
  @IsOptional()
  @IsBoolean()
  personalization_enabled?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  preferred_brands?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  product_preferences?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  shopping_habits?: string[];
}

export class ConfirmSavePreferenceDto {
  @IsIn(["preferred_brands", "product_preferences", "shopping_habits"])
  category!: "preferred_brands" | "product_preferences" | "shopping_habits";

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  value!: string;

  @IsOptional()
  @IsBoolean()
  enable_personalization?: boolean;
}
