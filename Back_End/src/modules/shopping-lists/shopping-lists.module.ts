import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ShoppingList } from "./entities/shopping-list.entity";
import { ShoppingListItem } from "./entities/shopping-list-item.entity";
import { Product } from "../products/entities/products.entity";
import { ShoppingListsService } from "./shopping-lists.service";
import { ShoppingListsController } from "./shopping-lists.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([ShoppingList, ShoppingListItem, Product]),
  ],
  controllers: [ShoppingListsController],
  providers: [ShoppingListsService],
  exports: [ShoppingListsService],
})
export class ShoppingListsModule {}
