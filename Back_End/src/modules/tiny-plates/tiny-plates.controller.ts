import {
  Controller,
  Get,
  Param,
  Query,
  ValidationPipe,
} from "@nestjs/common";
import { TinyPlatesService } from "./tiny-plates.service";
import {
  PantryRecipesQueryDto,
  PopularRecipesQueryDto,
  SearchRecipesQueryDto,
  ShoppingListQueryDto,
  SubstitutionsQueryDto,
} from "./dto/tiny-plates.dto";

const queryPipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: false,
});

@Controller("tiny-plates")
export class TinyPlatesController {
  constructor(private readonly tinyPlatesService: TinyPlatesService) {}

  @Get("search")
  async searchRecipes(@Query(queryPipe) query: SearchRecipesQueryDto) {
    return this.tinyPlatesService.searchRecipes(query);
  }

  @Get("pantry")
  async findByPantry(@Query(queryPipe) query: PantryRecipesQueryDto) {
    return this.tinyPlatesService.findByPantry(query);
  }

  @Get("recipes/:id")
  async getRecipeById(@Param("id") id: string) {
    return this.tinyPlatesService.getRecipeById(id);
  }

  @Get("shopping-list")
  async getShoppingList(@Query(queryPipe) query: ShoppingListQueryDto) {
    return this.tinyPlatesService.getShoppingList(query);
  }

  @Get("substitutions")
  async getSubstitutions(@Query(queryPipe) query: SubstitutionsQueryDto) {
    return this.tinyPlatesService.getSubstitutions(query);
  }

  @Get("popular")
  async getPopularRecipes(@Query(queryPipe) query: PopularRecipesQueryDto) {
    return this.tinyPlatesService.getPopularRecipes(query);
  }
}
