import "dotenv/config";
import "reflect-metadata";
import { DataSource } from "typeorm";
import { validate } from "class-validator";
import { plainToInstance } from "class-transformer";
import dataSourceOptions from "../config/database.config";
import { Category } from "../modules/category/entities/category.entity";
import { Product } from "../modules/products/entities/products.entity";
import { CreateProductDto } from "../modules/products/dto/products.dto";

type SeedProductDefinition = {
  name: string;
  categoryAliases: string[];
  brand: string;
  description: string;
  price: number; // BDT
  stock: number;
  unit: string;
  image_url?: string;
};

// 50 realistic Bangladesh market products mapped to existing category names.
// Every product points to a verified unique local image under Front-end/public/images/products/.
const SEED_PRODUCTS: SeedProductDefinition[] = [
  // --- Groceries (13) ---
  {
    name: "Miniket Rice Premium",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "ACI Pure",
    description: "Long-grain polished Miniket rice suitable for everyday steamed meals.",
    price: 78,
    stock: 120,
    unit: "kg",
    image_url: "/images/products/miniket-rice-premium.jpg",
  },
  {
    name: "Chinigura Aromatic Rice",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Pran",
    description: "Fragrant short-grain Chinigura rice ideal for polao, biryani, and khichuri.",
    price: 145,
    stock: 65,
    unit: "kg",
    image_url: "/images/products/chinigura-aromatic-rice.jpg",
  },
  {
    name: "Red Lentil (Masoor Dal)",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Teer",
    description: "Clean, protein-rich small-grain deshi red lentils for daily dal.",
    price: 135,
    stock: 80,
    unit: "kg",
    image_url: "/images/products/red-lentil-masoor-dal.jpg",
  },
  {
    name: "Mung Bean (Moong Dal)",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Fresh",
    description: "Golden split mung beans with a mild flavor for khichuri and curry.",
    price: 165,
    stock: 55,
    unit: "kg",
    image_url: "/images/products/mung-bean-moong-dal.jpg",
  },
  {
    name: "Fortified Soyabean Oil",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Rupchanda",
    description: "Vitamin A enriched refined soyabean cooking oil in a sealed bottle.",
    price: 175,
    stock: 90,
    unit: "liter",
    image_url: "/images/products/fortified-soyabean-oil.jpg",
  },
  {
    name: "Pure Mustard Oil",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Radhuni",
    description: "Cold-pressed pungent mustard oil for traditional Bangladeshi cooking and bhorta.",
    price: 295,
    stock: 45,
    unit: "liter",
    image_url: "/images/products/pure-mustard-oil.jpg",
  },
  {
    name: "Whole Wheat Atta",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Teer",
    description: "Finely milled whole wheat flour for soft roti and paratha.",
    price: 68,
    stock: 100,
    unit: "kg",
    image_url: "/images/products/whole-wheat-atta.jpg",
  },
  {
    name: "Refined White Sugar",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Fresh",
    description: "Fine crystal refined sugar for tea, desserts, and everyday baking.",
    price: 130,
    stock: 75,
    unit: "kg",
    image_url: "/images/products/refined-white-sugar.jpg",
  },
  {
    name: "Iodized Vacuum Salt",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "ACI Pure",
    description: "Free-flowing refined iodized table salt for everyday cooking.",
    price: 42,
    stock: 150,
    unit: "kg",
    image_url: "/images/products/iodized-vacuum-salt.jpg",
  },
  {
    name: "Turmeric Powder (Holud)",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Radhuni",
    description: "Bright aromatic ground turmeric powder packed to lock in freshness.",
    price: 115,
    stock: 70,
    unit: "200g pack",
    image_url: "/images/products/turmeric-powder-holud.jpg",
  },
  {
    name: "Red Chili Powder (Morich)",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Pran",
    description: "Pure ground red chili powder for rich color and balanced heat.",
    price: 125,
    stock: 65,
    unit: "200g pack",
    image_url: "/images/products/red-chili-powder-morich.jpg",
  },
  {
    name: "Cumin Powder (Jira)",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Radhuni",
    description: "Freshly roasted and ground cumin spice for curries and marinades.",
    price: 160,
    stock: 50,
    unit: "100g pack",
    image_url: "/images/products/cumin-powder-jira.jpg",
  },
  {
    name: "Chickpeas (Chola Boot)",
    categoryAliases: ["Groceries", "Grocery"],
    brand: "Fresh",
    description: "Cleaned whole brown chickpeas ideal for bhuna, salads, and snacks.",
    price: 120,
    stock: 60,
    unit: "kg",
    image_url: "/images/products/chickpeas-chola-boot.jpg",
  },

  // --- Fruits (7) --- (Note: Banana, Green Grapes, Orange, Red Apple already exist in DB)
  {
    name: "Himsagar Mango",
    categoryAliases: ["Fruits", "Fruits & Vegetables"],
    brand: "Rajshahi Farm",
    description: "Sweet, fiberless Rajshahi Himsagar mangoes naturally ripened without chemicals.",
    price: 160,
    stock: 40,
    unit: "kg",
    image_url: "/images/products/himsagar-mango.jpg",
  },
  {
    name: "Ripe Deshi Papaya",
    categoryAliases: ["Fruits", "Fruits & Vegetables"],
    brand: "FreshMart Farm",
    description: "Naturally sweet orange-fleshed papaya rich in vitamins and fiber.",
    price: 110,
    stock: 35,
    unit: "kg",
    image_url: "/images/products/ripe-deshi-papaya.jpg",
  },
  {
    name: "Pink Dragon Fruit",
    categoryAliases: ["Fruits", "Fruits & Vegetables"],
    brand: "Green Harvest",
    description: "Locally grown fresh pink dragon fruit with mildly sweet juicy pulp.",
    price: 320,
    stock: 25,
    unit: "kg",
    image_url: "/images/products/pink-dragon-fruit.jpg",
  },
  {
    name: "Kazi Guava (Peyara)",
    categoryAliases: ["Fruits", "Fruits & Vegetables"],
    brand: "FreshMart Farm",
    description: "Crisp green Kazi guavas packed with vitamin C.",
    price: 85,
    stock: 55,
    unit: "kg",
    image_url: "/images/products/kazi-guava-peyara.jpg",
  },
  {
    name: "Sweet Pomegranate (Dalim)",
    categoryAliases: ["Fruits", "Fruits & Vegetables"],
    brand: "Fresh Select",
    description: "Ruby-red juicy pomegranates bursting with sweet tangy arils.",
    price: 420,
    stock: 22,
    unit: "kg",
    image_url: "/images/products/sweet-pomegranate-dalim.jpg",
  },
  {
    name: "Fresh Watermelon (Tormuj)",
    categoryAliases: ["Fruits", "Fruits & Vegetables"],
    brand: "Deshi Harvest",
    description: "Refreshing sweet red watermelon perfect for hot days.",
    price: 260,
    stock: 20,
    unit: "piece",
    image_url: "/images/products/fresh-watermelon-tormuj.jpg",
  },
  {
    name: "Deshi Pineapple (Anaros)",
    categoryAliases: ["Fruits", "Fruits & Vegetables"],
    brand: "Madhupur Farm",
    description: "Juicy Madhupur pineapple with balanced sweetness and tropical aroma.",
    price: 75,
    stock: 38,
    unit: "piece",
    image_url: "/images/products/deshi-pineapple-anaros.jpg",
  },

  // --- Vegetables (10) ---
  {
    name: "Deshi Potato (Aloo)",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "FreshMart Farm",
    description: "Fresh farm-picked potatoes ideal for curry, fries, and mashed bhorta.",
    price: 45,
    stock: 150,
    unit: "kg",
    image_url: "/images/products/deshi-potato-aloo.jpg",
  },
  {
    name: "Deshi Red Onion",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "Pabna Farm",
    description: "Aromatic medium-sized local red onions essential for Bangladeshi dishes.",
    price: 95,
    stock: 110,
    unit: "kg",
    image_url: "/images/products/deshi-red-onion.jpg",
  },
  {
    name: "Fresh Tomato",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "FreshMart Farm",
    description: "Vine-ripened red tomatoes great for salads, curries, and sauces.",
    price: 80,
    stock: 70,
    unit: "kg",
    image_url: "/images/products/fresh-tomato.png",
  },
  {
    name: "Deshi Garlic (Roshun)",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "Deshi Agro",
    description: "Firm aromatic garlic bulbs with strong traditional flavor.",
    price: 210,
    stock: 50,
    unit: "kg",
    image_url: "/images/products/deshi-garlic-roshun.jpg",
  },
  {
    name: "Fresh Ginger (Ada)",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "FreshMart Farm",
    description: "Clean fresh ginger roots ideal for curries, tea, and marinades.",
    price: 240,
    stock: 45,
    unit: "kg",
    image_url: "/images/products/fresh-ginger-ada.jpg",
  },
  {
    name: "Green Chili (Kacha Morich)",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "FreshMart Farm",
    description: "Spicy farm-fresh green chilies to elevate everyday meals.",
    price: 60,
    stock: 60,
    unit: "250g pack",
    image_url: "/images/products/green-chili-kacha-morich.jpg",
  },
  {
    name: "Long Eggplant (Begun)",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "Green Harvest",
    description: "Tender purple eggplants perfect for begun bhaja and bhorta.",
    price: 75,
    stock: 45,
    unit: "kg",
    image_url: "/images/products/long-eggplant-begun.jpg",
  },
  {
    name: "Fresh Cucumber (Shosha)",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "Green Harvest",
    description: "Crisp hydrating cucumbers suited for salads and raita.",
    price: 65,
    stock: 55,
    unit: "kg",
    image_url: "/images/products/fresh-cucumber-shosha.jpg",
  },
  {
    name: "Bottle Gourd (Lau)",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "FreshMart Farm",
    description: "Tender green bottle gourd for light, nutritious family curries.",
    price: 60,
    stock: 30,
    unit: "piece",
    image_url: "/images/products/bottle-gourd-lau.jpg",
  },
  {
    name: "Fresh Coriander Leaf (Dhonia)",
    categoryAliases: ["Vegetables", "Fruits & Vegetables"],
    brand: "Green Harvest",
    description: "Fragrant freshly cut coriander leaves for garnishing and chutney.",
    price: 30,
    stock: 50,
    unit: "bunch",
    image_url: "/images/products/fresh-coriander-leaf-dhonia.jpg",
  },

  // --- Snacks (10) ---
  {
    name: "Bombay Chanachur",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Bombay Sweets",
    description: "Crunchy spicy savory mix with fried lentils, peanuts, and sev.",
    price: 55,
    stock: 95,
    unit: "300g pack",
    image_url: "/images/products/bombay-chanachur.jpg",
  },
  {
    name: "Classic Potato Crackers",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Bombay Sweets",
    description: "Light crispy potato crackers seasoned with mild salt and spices.",
    price: 25,
    stock: 160,
    unit: "pack",
    image_url: "/images/products/classic-potato-crackers.jpg",
  },
  {
    name: "Masala Instant Noodles",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Maggi",
    description: "Quick-cooking masala flavored noodles with signature spice tastemaker.",
    price: 160,
    stock: 80,
    unit: "8-pack",
    image_url: "/images/products/masala-instant-noodles.jpg",
  },
  {
    name: "Mr. Cookie Butter Biscuits",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Pran",
    description: "Rich buttery baked biscuits ideal with evening tea.",
    price: 45,
    stock: 110,
    unit: "pack",
    image_url: "/images/products/mr-cookie-butter-biscuits.jpg",
  },
  {
    name: "Marie Gold Biscuits",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Olympic",
    description: "Light crisp tea-time Marie biscuits low in oil and sweetness.",
    price: 50,
    stock: 120,
    unit: "200g pack",
    image_url: "/images/products/marie-gold-biscuits.jpg",
  },
  {
    name: "Special Toast Rusk",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Well Food",
    description: "Twice-baked golden crunchy toast rusks for morning breakfast.",
    price: 90,
    stock: 60,
    unit: "300g pack",
    image_url: "/images/products/special-toast-rusk.jpg",
  },
  {
    name: "Salted Roasted Peanuts",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Pran",
    description: "Crunchy oven-roasted salted peanuts packed for on-the-go snacking.",
    price: 60,
    stock: 85,
    unit: "150g pack",
    image_url: "/images/products/salted-roasted-peanuts.jpg",
  },
  {
    name: "Chocolate Cream Biscuits",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Olympic",
    description: "Crisp dark cocoa sandwich biscuits filled with smooth chocolate cream.",
    price: 40,
    stock: 130,
    unit: "pack",
    image_url: "/images/products/chocolate-cream-biscuits.jpg",
  },
  {
    name: "Hot Tomato Ketchup",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Pran",
    description: "Tangy spiced tomato sauce ideal for fries, snacks, and noodles.",
    price: 135,
    stock: 65,
    unit: "500g bottle",
    image_url: "/images/products/hot-tomato-ketchup.jpg",
  },
  {
    name: "Mixed Fruit Jam",
    categoryAliases: ["Snacks", "Snacks & Packaged Food"],
    brand: "Ahmed",
    description: "Sweet mixed fruit spread made for bread, toast, and paratha.",
    price: 185,
    stock: 40,
    unit: "450g jar",
    image_url: "/images/products/mixed-fruit-jam.jpg",
  },

  // --- Household Essentials (10) ---
  {
    name: "Lemon Dishwashing Liquid",
    categoryAliases: ["Household Essentials"],
    brand: "Vim",
    description: "Concentrated grease-cutting lemon dishwash liquid gentle on hands.",
    price: 165,
    stock: 70,
    unit: "500ml bottle",
    image_url: "/images/products/lemon-dishwashing-liquid.jpg",
  },
  {
    name: "Active Detergent Powder",
    categoryAliases: ["Household Essentials"],
    brand: "Surf Excel",
    description: "Tough stain-removing laundry detergent powder for bright clean clothes.",
    price: 220,
    stock: 80,
    unit: "kg",
    image_url: "/images/products/active-detergent-powder.jpg",
  },
  {
    name: "Disinfectant Floor Cleaner",
    categoryAliases: ["Household Essentials"],
    brand: "Lizol",
    description: "Citrus-scented surface cleaner that leaves floors hygienic and fresh.",
    price: 195,
    stock: 55,
    unit: "500ml bottle",
    image_url: "/images/products/disinfectant-floor-cleaner.jpg",
  },
  {
    name: "Power Plus Toilet Cleaner",
    categoryAliases: ["Household Essentials"],
    brand: "Harpic",
    description: "Thick liquid toilet bowl cleaner that removes stubborn stains and odor.",
    price: 145,
    stock: 65,
    unit: "500ml bottle",
    image_url: "/images/products/power-plus-toilet-cleaner.jpg",
  },
  {
    name: "Liquid Hand Wash Pump",
    categoryAliases: ["Household Essentials"],
    brand: "Dettol",
    description: "Antibacterial foaming hand wash with gentle skin protection.",
    price: 175,
    stock: 60,
    unit: "200ml bottle",
    image_url: "/images/products/liquid-hand-wash-pump.jpg",
  },
  {
    name: "Laundry Bar Soap",
    categoryAliases: ["Household Essentials"],
    brand: "Wheel",
    description: "Value-pack lemon fresh laundry soap bar for everyday handwashing.",
    price: 35,
    stock: 140,
    unit: "piece",
    image_url: "/images/products/laundry-bar-soap.jpg",
  },
  {
    name: "Soft Kitchen Tissue Roll",
    categoryAliases: ["Household Essentials"],
    brand: "Bashundhara",
    description: "Absorbent two-ply kitchen towel roll for spills and food prep.",
    price: 85,
    stock: 90,
    unit: "roll",
    image_url: "/images/products/soft-kitchen-tissue-roll.jpg",
  },
  {
    name: "Facial Tissue Box",
    categoryAliases: ["Household Essentials"],
    brand: "Bashundhara",
    description: "Ultra-soft white facial tissues suitable for home and office use.",
    price: 95,
    stock: 85,
    unit: "120-sheet box",
    image_url: "/images/products/facial-tissue-box.jpg",
  },
  {
    name: "Heavy-Duty Garbage Bags",
    categoryAliases: ["Household Essentials"],
    brand: "CleanMate",
    description: "Leak-resistant medium household waste bags on an easy-tear roll.",
    price: 110,
    stock: 70,
    unit: "30-bag roll",
    image_url: "/images/products/heavy-duty-garbage-bags.jpg",
  },
  {
    name: "Sparkle Glass Cleaner Spray",
    categoryAliases: ["Household Essentials"],
    brand: "Colin",
    description: "Streak-free spray cleaner for windows, mirrors, and glass tables.",
    price: 155,
    stock: 45,
    unit: "500ml bottle",
    image_url: "/images/products/sparkle-glass-cleaner-spray.jpg",
  },
];

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

async function run() {
  const ds = new DataSource({
    ...dataSourceOptions,
    logging: false,
  });

  await ds.initialize();
  try {
    const categoryRepo = ds.getRepository(Category);
    const productRepo = ds.getRepository(Product);

    const categories = await categoryRepo.find({ order: { name: "ASC" } });
    const categoryByName = new Map<string, Category>();
    for (const category of categories) {
      categoryByName.set(normalize(category.name), category);
    }

    const existingProducts = await productRepo.find({
      relations: ["category"],
    });
    const existingByName = new Map<string, Product>();
    for (const p of existingProducts) {
      existingByName.set(normalize(p.name), p);
    }

    const inserted: Array<{ name: string; category: string; price: number; unit: string; stock: number; image_url?: string }> = [];
    const updatedImages: Array<{ name: string; image_url: string }> = [];
    const skippedDuplicates: Array<{ name: string; reason: string }> = [];
    const skippedMissingCategory: Array<{ name: string; aliases: string[] }> = [];
    const failedValidation: Array<{ name: string; reason: string }> = [];

    for (const item of SEED_PRODUCTS) {
      let matchedCategory: Category | undefined;
      for (const alias of item.categoryAliases) {
        matchedCategory = categoryByName.get(normalize(alias));
        if (matchedCategory) break;
      }

      if (!matchedCategory) {
        skippedMissingCategory.push({
          name: item.name,
          aliases: item.categoryAliases,
        });
        continue;
      }

      const normName = normalize(item.name);
      const existing = existingByName.get(normName);
      if (existing) {
        // Safely backfill image_url only when the existing seeded product has none set
        if (!existing.image_url?.trim() && item.image_url) {
          const dto = plainToInstance(CreateProductDto, {
            name: existing.name,
            category_id: existing.category_id,
            brand: existing.brand || undefined,
            description: existing.description || undefined,
            image_url: item.image_url,
            price: Number(existing.price),
            stock: existing.stock,
            unit: existing.unit,
          });

          const errors = await validate(dto, {
            whitelist: true,
            forbidNonWhitelisted: true,
          });
          if (errors.length > 0) {
            failedValidation.push({
              name: item.name,
              reason: errors
                .map((e) => Object.values(e.constraints || {}).join(", "))
                .join("; "),
            });
            continue;
          }

          await productRepo.update(existing.id, {
            image_url: item.image_url,
            updated_at: new Date(),
          });
          existing.image_url = item.image_url;
          updatedImages.push({ name: existing.name, image_url: item.image_url });
          continue;
        }

        skippedDuplicates.push({
          name: item.name,
          reason: "Product with same name already exists in database",
        });
        continue;
      }

      const dto = plainToInstance(CreateProductDto, {
        name: item.name,
        category_id: matchedCategory.id,
        brand: item.brand,
        description: item.description,
        image_url: item.image_url,
        price: item.price,
        stock: item.stock,
        unit: item.unit,
      });

      const errors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      if (errors.length > 0) {
        failedValidation.push({
          name: item.name,
          reason: errors
            .map((e) => Object.values(e.constraints || {}).join(", "))
            .join("; "),
        });
        continue;
      }

      const entity = productRepo.create({
        name: dto.name,
        category_id: dto.category_id,
        brand: dto.brand,
        description: dto.description,
        image_url: dto.image_url,
        price: dto.price,
        stock: dto.stock,
        unit: dto.unit,
      });

      const saved = await productRepo.save(entity);
      existingByName.set(normName, saved);

      inserted.push({
        name: item.name,
        category: matchedCategory.name,
        price: item.price,
        unit: item.unit,
        stock: item.stock,
        image_url: item.image_url,
      });
    }

    const totalInDb = await productRepo.count();

    console.log("=== FRESHMART BD PRODUCT SEED REPORT ===");
    console.log(`Existing categories found: ${categories.map((c) => c.name).join(", ")}`);
    console.log(`Seed catalog size: ${SEED_PRODUCTS.length}`);
    console.log(`Inserted: ${inserted.length}`);
    console.log(`Updated image_url: ${updatedImages.length}`);
    console.log(`Skipped (duplicate): ${skippedDuplicates.length}`);
    console.log(`Skipped (missing category): ${skippedMissingCategory.length}`);
    console.log(`Failed validation: ${failedValidation.length}`);
    console.log(`Total products now in database: ${totalInDb}`);

    if (inserted.length > 0) {
      console.log("\n--- INSERTED PRODUCTS ---");
      for (const p of inserted) {
        console.log(`  + ${p.name} | ${p.category} | ৳${p.price.toFixed(2)} / ${p.unit} | stock=${p.stock} | img=${p.image_url || "none"}`);
      }
    }

    if (updatedImages.length > 0) {
      console.log("\n--- UPDATED IMAGE URLS ---");
      for (const u of updatedImages) {
        console.log(`  ~ ${u.name} -> ${u.image_url}`);
      }
    }

    if (skippedDuplicates.length > 0) {
      console.log("\n--- SKIPPED DUPLICATES ---");
      for (const d of skippedDuplicates) {
        console.log(`  = ${d.name} (${d.reason})`);
      }
    }

    if (skippedMissingCategory.length > 0) {
      console.log("\n--- SKIPPED MISSING CATEGORY ---");
      for (const m of skippedMissingCategory) {
        console.log(`  ! ${m.name} (looked for: ${m.aliases.join(" / ")})`);
      }
    }

    if (failedValidation.length > 0) {
      console.log("\n--- FAILED VALIDATION ---");
      for (const f of failedValidation) {
        console.log(`  x ${f.name}: ${f.reason}`);
      }
    }
  } finally {
    await ds.destroy();
  }
}

run().catch((error) => {
  console.error("SEED_FAILED:", error);
  process.exit(1);
});
