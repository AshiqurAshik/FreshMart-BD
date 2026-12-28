import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  HttpException,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { ConfigService } from "@nestjs/config";
import { AxiosError } from "axios";
import { firstValueFrom } from "rxjs";
import {
  PantryRecipesQueryDto,
  PopularRecipesQueryDto,
  SearchRecipesQueryDto,
  ShoppingListQueryDto,
  SubstitutionsQueryDto,
} from "./dto/tiny-plates.dto";

@Injectable()
export class TinyPlatesService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  private getApiKey(): string {
    const apiKey = this.configService
      .get<string>("FRESHMART_TINYPLATES_API_KEY")
      ?.trim();

    if (!apiKey) {
      throw new InternalServerErrorException(
        "Tiny Plates integration is not configured on the server.",
      );
    }

    return apiKey;
  }

  private cleanParams(
    params: Record<string, string | number | undefined>,
  ): Record<string, string | number> {
    const cleaned: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && String(value).trim() !== "") {
        cleaned[key] =
          typeof value === "string" ? value.trim() : value;
      }
    }
    return cleaned;
  }

  private async request<T = unknown>(
    path: string,
    params?: Record<string, string | number | undefined>,
  ): Promise<T> {
    const apiKey = this.getApiKey();

    try {
      const response = await firstValueFrom(
        this.httpService.get<T>(path, {
          params: params ? this.cleanParams(params) : undefined,
          headers: {
            Authorization: `Bearer ${apiKey}`,
            Accept: "application/json",
          },
        }),
      );

      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        if (error.code === "ECONNABORTED") {
          throw new GatewayTimeoutException(
            "Tiny Plates request timed out. Please try again.",
          );
        }

        if (error.response) {
          const status = error.response.status;
          const upstreamData = error.response.data;

          if (
            upstreamData &&
            typeof upstreamData === "object" &&
            !Array.isArray(upstreamData)
          ) {
            throw new HttpException(upstreamData as Record<string, unknown>, status);
          }

          throw new HttpException(
            {
              message:
                typeof upstreamData === "string" && upstreamData.trim()
                  ? upstreamData
                  : "Tiny Plates API returned an error.",
            },
            status,
          );
        }

        throw new BadGatewayException(
          "Unable to reach the Tiny Plates service.",
        );
      }

      throw new InternalServerErrorException(
        "Unexpected error while communicating with Tiny Plates.",
      );
    }
  }

  async searchRecipes(query: SearchRecipesQueryDto) {
    const searchQuery = query.query?.trim() || query.q?.trim();
    if (!searchQuery) {
      throw new BadRequestException(
        "Query parameter 'query' (or 'q') is required.",
      );
    }

    return this.request("/search", {
      query: searchQuery,
      limit: query.limit,
      offset: query.offset,
      page: query.page,
      cuisine: query.cuisine,
      diet: query.diet,
      difficulty: query.difficulty,
      max_time: query.max_time,
    });
  }

  async findByPantry(query: PantryRecipesQueryDto) {
    return this.request("/pantry", {
      ingredients: query.ingredients,
      limit: query.limit,
      offset: query.offset,
      diet: query.diet,
      max_time: query.max_time,
      exclude: query.exclude,
    });
  }

  async getRecipeById(id: string) {
    const trimmedId = id?.trim();
    if (!trimmedId) {
      throw new BadRequestException("Recipe ID is required.");
    }
    return this.request(`/recipes/${encodeURIComponent(trimmedId)}`);
  }

  async getShoppingList(query: ShoppingListQueryDto) {
    const recipes = query.recipes?.trim() || query.ids?.trim();
    if (!recipes) {
      throw new BadRequestException(
        "Query parameter 'recipes' (or 'ids') is required.",
      );
    }

    return this.request("/shopping-list", {
      recipes,
    });
  }

  async getSubstitutions(query: SubstitutionsQueryDto) {
    const ingredients =
      query.ingredients?.trim() || query.ingredient?.trim();
    if (!ingredients) {
      throw new BadRequestException(
        "Query parameter 'ingredients' (or 'ingredient') is required.",
      );
    }

    return this.request("/substitutions", {
      ingredients,
      diet: query.diet,
      limit: query.limit,
    });
  }

  async getPopularRecipes(query: PopularRecipesQueryDto) {
    return this.request("/popular", {
      limit: query.limit,
      offset: query.offset,
      page: query.page,
      cuisine: query.cuisine,
      diet: query.diet,
    });
  }
}
