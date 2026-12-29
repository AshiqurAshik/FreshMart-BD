import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import { ShoppingListsService } from "./shopping-lists.service";
import {
  AddShoppingListItemDto,
  BulkAddShoppingListItemsDto,
  CreateShoppingListDto,
  UpdateShoppingListDto,
  UpdateShoppingListItemDto,
} from "./dto/shopping-lists.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

const bodyPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: false,
  transform: true,
});

@Controller("shopping-lists")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("customer", "super_admin")
export class ShoppingListsController {
  constructor(
    private readonly shoppingListsService: ShoppingListsService,
  ) {}

  @Post()
  async create(@Req() req: any, @Body(bodyPipe) dto: CreateShoppingListDto) {
    return await this.shoppingListsService.create(req.user.user_id, dto);
  }

  @Get()
  async findAll(@Req() req: any) {
    return await this.shoppingListsService.findAllForUser(req.user.user_id);
  }

  @Get(":id")
  async findOne(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return await this.shoppingListsService.findOneForUser(id, req.user.user_id);
  }

  @Patch(":id")
  async update(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(bodyPipe) dto: UpdateShoppingListDto,
  ) {
    return await this.shoppingListsService.updateForUser(
      id,
      req.user.user_id,
      dto,
    );
  }

  @Delete(":id")
  async remove(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return await this.shoppingListsService.removeForUser(id, req.user.user_id);
  }

  @Post(":id/items")
  async addItem(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(bodyPipe) dto: AddShoppingListItemDto,
  ) {
    return await this.shoppingListsService.addItemForUser(
      id,
      req.user.user_id,
      dto,
    );
  }

  @Post(":id/items/bulk")
  async bulkAddItems(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(bodyPipe) dto: BulkAddShoppingListItemsDto,
  ) {
    return await this.shoppingListsService.bulkAddItemsForUser(
      id,
      req.user.user_id,
      dto,
    );
  }

  @Patch(":id/items/:itemId")
  async updateItem(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("itemId", new ParseUUIDPipe()) itemId: string,
    @Body(bodyPipe) dto: UpdateShoppingListItemDto,
  ) {
    return await this.shoppingListsService.updateItemForUser(
      id,
      itemId,
      req.user.user_id,
      dto,
    );
  }

  @Delete(":id/items/:itemId")
  async removeItem(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("itemId", new ParseUUIDPipe()) itemId: string,
  ) {
    return await this.shoppingListsService.removeItemForUser(
      id,
      itemId,
      req.user.user_id,
    );
  }
}
