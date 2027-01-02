import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { ProductService } from "./products.service";
import { CreateProductDto, UpdateProductDto } from "./dto/products.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import {
  ImgbbUploadService,
  MAX_IMAGE_FILE_SIZE_BYTES,
} from "../uploads/imgbb-upload.service";

type ProductUploadedFiles = {
  image?: Express.Multer.File[];
  secondary_image?: Express.Multer.File[];
};

const PRODUCT_FILES_INTERCEPTOR = FileFieldsInterceptor(
  [
    { name: "image", maxCount: 1 },
    { name: "secondary_image", maxCount: 1 },
  ],
  {
    storage: memoryStorage(),
    limits: {
      fileSize: MAX_IMAGE_FILE_SIZE_BYTES,
      files: 2,
    },
  },
);

@Controller("products")
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly imgbbUploadService: ImgbbUploadService,
  ) {}

  // PUBLIC: All users and guests can view products
  @Get()
  async getProducts() {
    return await this.productService.getProducts();
  }

  // PUBLIC: All users and guests can view a single product
  @Get(":id")
  async getProduct(@Param("id") id: string) {
    return await this.productService.getProduct(id);
  }

  // ADMIN & SUPER ADMIN: Create products (including image uploads)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Post()
  @UseInterceptors(PRODUCT_FILES_INTERCEPTOR)
  async createProduct(
    @Req() req: { headers?: Record<string, string | string[] | undefined>; user?: { role?: string } },
    @Body() rawBody: Record<string, unknown>,
    @UploadedFiles() files?: ProductUploadedFiles,
  ) {
    const isMultipart = this.isMultipartRequest(req);
    const mainFile = files?.image?.[0];
    const secondaryFile = files?.secondary_image?.[0];

    const dto = await this.validateProductDto(
      CreateProductDto,
      isMultipart ? this.stripClientImageUrls(rawBody) : rawBody,
    );

    if (mainFile) {
      const uploaded = await this.imgbbUploadService.uploadImage(mainFile);
      dto.image_url = uploaded.url;
    }

    if (secondaryFile) {
      const uploaded =
        await this.imgbbUploadService.uploadImage(secondaryFile);
      dto.secondary_img_url = uploaded.url;
    }

    return await this.productService.createProduct(dto);
  }

  // ADMIN & SUPER ADMIN: Update products (including image uploads)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Patch(":id")
  @UseInterceptors(PRODUCT_FILES_INTERCEPTOR)
  async updateProduct(
    @Param("id") id: string,
    @Req() req: { headers?: Record<string, string | string[] | undefined>; user?: { role?: string } },
    @Body() rawBody: Record<string, unknown>,
    @UploadedFiles() files?: ProductUploadedFiles,
  ) {
    const isMultipart = this.isMultipartRequest(req);
    const mainFile = files?.image?.[0];
    const secondaryFile = files?.secondary_image?.[0];
    const removeMain = rawBody?.remove_image === "true";
    const removeSecondary = rawBody?.remove_secondary_image === "true";

    const dto = await this.validateProductDto(
      UpdateProductDto,
      isMultipart ? this.stripClientImageUrls(rawBody) : rawBody,
    );

    if (mainFile) {
      const uploaded = await this.imgbbUploadService.uploadImage(mainFile);
      dto.image_url = uploaded.url;
    } else if (removeMain) {
      dto.image_url = null;
    }

    if (secondaryFile) {
      const uploaded =
        await this.imgbbUploadService.uploadImage(secondaryFile);
      dto.secondary_img_url = uploaded.url;
    } else if (removeSecondary) {
      dto.secondary_img_url = null;
    }

    return await this.productService.updateProduct(id, dto);
  }

  // ADMIN & SUPER ADMIN: Delete products
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Delete(":id")
  async deleteProduct(@Param("id") id: string) {
    return await this.productService.deleteProduct(id);
  }

  private isMultipartRequest(req: {
    headers?: Record<string, string | string[] | undefined>;
  }): boolean {
    const raw = req.headers?.["content-type"];
    const value = Array.isArray(raw) ? raw[0] : raw;
    return typeof value === "string" && value.toLowerCase().includes("multipart/form-data");
  }

  private stripClientImageUrls(
    rawBody: Record<string, unknown>,
  ): Record<string, unknown> {
    const cleaned = { ...rawBody };
    delete cleaned.image_url;
    delete cleaned.secondary_img_url;
    delete cleaned.remove_image;
    delete cleaned.remove_secondary_image;

    if (cleaned.brand === "") cleaned.brand = undefined;
    if (cleaned.description === "") cleaned.description = undefined;
    if (
      cleaned.discount_percentage === "" ||
      cleaned.discount_percentage === null
    ) {
      delete cleaned.discount_percentage;
    }

    return cleaned;
  }

  private async validateProductDto<T extends object>(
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
      throw new BadRequestException("Invalid product payload.");
    }
    return instance;
  }
}
