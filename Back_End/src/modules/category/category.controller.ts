import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CategoryService } from "./category.service";
import { CreateCategoryDto, UpdateCategoryDto } from "./dto/category.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import {
  ImgbbUploadService,
  MAX_IMAGE_FILE_SIZE_BYTES,
} from "../uploads/imgbb-upload.service";

const CATEGORY_IMAGE_INTERCEPTOR = FileInterceptor("image", {
  storage: memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_FILE_SIZE_BYTES,
    files: 1,
  },
});

@Controller(["categories", "category"])
export class CategoryController {
  constructor(
    private readonly categoryService: CategoryService,
    private readonly imgbbUploadService: ImgbbUploadService,
  ) {}

  // PUBLIC: Anyone can browse categories
  @Get()
  async getCategories(@Query("include_products") includeProducts?: string) {
    const shouldInclude = includeProducts === "true" || includeProducts === "1";
    return await this.categoryService.getCategories(shouldInclude);
  }

  // PUBLIC: Anyone can view category details
  @Get(":id")
  async getCategory(
    @Param("id") id: string,
    @Query("include_products") includeProducts?: string,
  ) {
    const shouldInclude = includeProducts === "true" || includeProducts === "1";
    return await this.categoryService.getCategory(id, shouldInclude);
  }

  // ADMIN & SUPER ADMIN: Create category (including image uploads)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Post()
  @UseInterceptors(CATEGORY_IMAGE_INTERCEPTOR)
  async createCategory(
    @Req() req: { headers?: Record<string, string | string[] | undefined>; user?: { role?: string } },
    @Body() rawBody: Record<string, unknown>,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const isMultipart = this.isMultipartRequest(req);

    const dto = await this.validateCategoryDto(
      CreateCategoryDto,
      isMultipart ? this.stripClientImageFields(rawBody) : rawBody,
    );

    if (file) {
      const uploaded = await this.imgbbUploadService.uploadImage(file);
      dto.image_url = uploaded.url;
    }

    return await this.categoryService.createCategory(dto);
  }

  // ADMIN & SUPER ADMIN: Update category (including image uploads)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Patch(":id")
  @UseInterceptors(CATEGORY_IMAGE_INTERCEPTOR)
  async updateCategory(
    @Param("id") id: string,
    @Req() req: { headers?: Record<string, string | string[] | undefined>; user?: { role?: string } },
    @Body() rawBody: Record<string, unknown>,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const isMultipart = this.isMultipartRequest(req);
    const removeImage = rawBody?.remove_image === "true";

    const dto = await this.validateCategoryDto(
      UpdateCategoryDto,
      isMultipart ? this.stripClientImageFields(rawBody) : rawBody,
    );

    if (file) {
      const uploaded = await this.imgbbUploadService.uploadImage(file);
      dto.image_url = uploaded.url;
    } else if (removeImage) {
      dto.image_url = null;
    }

    return await this.categoryService.updateCategory(id, dto);
  }

  // ADMIN & SUPER ADMIN: Delete category (respects product association constraint)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Delete(":id")
  async deleteCategory(@Param("id") id: string) {
    return await this.categoryService.deleteCategory(id);
  }

  private isMultipartRequest(req: {
    headers?: Record<string, string | string[] | undefined>;
  }): boolean {
    const raw = req.headers?.["content-type"];
    const value = Array.isArray(raw) ? raw[0] : raw;
    return (
      typeof value === "string" &&
      value.toLowerCase().includes("multipart/form-data")
    );
  }

  private stripClientImageFields(
    rawBody: Record<string, unknown>,
  ): Record<string, unknown> {
    const cleaned = { ...rawBody };
    delete cleaned.image_url;
    delete cleaned.remove_image;
    if (cleaned.description === "") cleaned.description = undefined;
    return cleaned;
  }

  private async validateCategoryDto<T extends object>(
    cls: new () => T,
    rawBody: Record<string, unknown>,
  ): Promise<T> {
    const instance = plainToInstance(cls, rawBody);
    const errors = await validate(instance, {
      whitelist: true,
      forbidNonWhitelisted: false,
    });
    if (errors.length > 0) {
      const pipe = new ValidationPipe();
      const factory = pipe.createExceptionFactory();
      throw factory(errors);
    }
    if (!instance || typeof instance !== "object") {
      throw new BadRequestException("Invalid category payload.");
    }
    return instance;
  }
}
