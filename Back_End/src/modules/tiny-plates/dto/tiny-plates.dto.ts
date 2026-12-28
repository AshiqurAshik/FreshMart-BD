import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class SearchRecipesQueryDto {
  /** Tiny Plates upstream parameter name (preferred). */
  @IsOptional()
  @IsString()
  query?: string;

  /** Optional alias forwarded to upstream `query`. */
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  offset?: string;

  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  cuisine?: string;

  @IsOptional()
  @IsString()
  diet?: string;

  @IsOptional()
  @IsString()
  difficulty?: string;

  @IsOptional()
  @IsString()
  max_time?: string;
}

export class PantryRecipesQueryDto {
  @IsString()
  @IsNotEmpty({ message: "Query parameter 'ingredients' is required" })
  ingredients!: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  offset?: string;

  @IsOptional()
  @IsString()
  diet?: string;

  @IsOptional()
  @IsString()
  max_time?: string;

  @IsOptional()
  @IsString()
  exclude?: string;
}

export class ShoppingListQueryDto {
  /** Tiny Plates upstream parameter name (preferred). e.g. "id1:4,id2" */
  @IsOptional()
  @IsString()
  recipes?: string;

  /** Optional alias forwarded to upstream `recipes`. */
  @IsOptional()
  @IsString()
  ids?: string;
}

export class SubstitutionsQueryDto {
  /** Tiny Plates upstream parameter name (preferred). e.g. "butter,cream" */
  @IsOptional()
  @IsString()
  ingredients?: string;

  /** Optional alias forwarded to upstream `ingredients`. */
  @IsOptional()
  @IsString()
  ingredient?: string;

  @IsOptional()
  @IsString()
  diet?: string;

  @IsOptional()
  @IsString()
  limit?: string;
}

export class PopularRecipesQueryDto {
  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  offset?: string;

  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  cuisine?: string;

  @IsOptional()
  @IsString()
  diet?: string;
}
