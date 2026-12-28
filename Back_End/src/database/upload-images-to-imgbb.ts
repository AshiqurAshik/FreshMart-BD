import "reflect-metadata";
import * as dotenv from "dotenv";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { DataSource } from "typeorm";
import dataSourceOptions from "../config/database.config";
import { Product } from "../modules/products/entities/products.entity";

// Load Back_End/.env first, and allow reading IMGBB_API_KEY from Front-end/.env too
dotenv.config({ path: resolve(process.cwd(), ".env") });
if (!process.env.IMGBB_API_KEY) {
  dotenv.config({ path: resolve(process.cwd(), "..", "Front-end", ".env") });
}

const IMGBB_UPLOAD_ENDPOINT = "https://api.imgbb.com/1/upload";

function isValidHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed.startsWith("https://")) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

function sanitizeImageName(filename: string): string {
  const safeBase = basename(filename);
  const withoutExt = safeBase.slice(0, safeBase.length - extname(safeBase).length);
  return (
    withoutExt
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "product"
  );
}

async function uploadToImgBB(
  apiKey: string,
  filePath: string,
  displayName: string,
): Promise<string> {
  const buffer = await readFile(filePath);
  const form = new FormData();
  form.append("key", apiKey);
  form.append("image", buffer.toString("base64"));
  form.append("name", sanitizeImageName(displayName));

  const response = await fetch(IMGBB_UPLOAD_ENDPOINT, {
    method: "POST",
    body: form,
  });

  let payload: {
    success?: boolean;
    data?: { url?: unknown };
    error?: { message?: string };
  } | null = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success !== true) {
    throw new Error(
      payload?.error?.message || `ImgBB HTTP ${response.status}`,
    );
  }

  const url = payload.data?.url;
  if (!isValidHttpsUrl(url)) {
    throw new Error("ImgBB response did not include a valid HTTPS data.url.");
  }

  return url.trim();
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    console.error(
      "MISSING_ENV: Set IMGBB_API_KEY in Front-end/.env or Back_End/.env before running this migration.",
    );
    process.exit(1);
  }

  const publicDir = resolve(process.cwd(), "..", "Front-end", "public");
  const ds = new DataSource({
    ...dataSourceOptions,
    logging: false,
  });

  await ds.initialize();
  try {
    const productRepo = ds.getRepository(Product);
    const products = await productRepo.find({ order: { name: "ASC" } });

    const uploaded: Array<{ id: string; name: string; url: string }> = [];
    const failed: Array<{ id: string; name: string; reason: string }> = [];
    const skippedAlreadyRemote: Array<{ id: string; name: string; url: string }> = [];

    for (const product of products) {
      const currentUrl = (product.image_url || "").trim();

      // Skip products that already have a valid public https:// URL
      if (currentUrl.startsWith("https://")) {
        skippedAlreadyRemote.push({
          id: product.id,
          name: product.name,
          url: currentUrl,
        });
        continue;
      }

      if (!currentUrl.startsWith("/images/products/")) {
        failed.push({
          id: product.id,
          name: product.name,
          reason: currentUrl
            ? `Unsupported local path: ${currentUrl}`
            : "Product has no image_url",
        });
        continue;
      }

      const filePath = resolve(publicDir, currentUrl.replace(/^\/+/, ""));
      if (!existsSync(filePath)) {
        failed.push({
          id: product.id,
          name: product.name,
          reason: `File not found on disk: ${filePath}`,
        });
        continue;
      }

      try {
        const imgbbUrl = await uploadToImgBB(apiKey, filePath, basename(filePath));
        // Update existing product record by ID — never create duplicates
        await productRepo.update(product.id, {
          image_url: imgbbUrl,
          updated_at: new Date(),
        });
        uploaded.push({ id: product.id, name: product.name, url: imgbbUrl });
        console.log(`OK | ${product.name} -> ${imgbbUrl}`);
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        failed.push({ id: product.id, name: product.name, reason });
        console.error(`FAIL | ${product.name}: ${reason}`);
      }

      // Gentle spacing to avoid ImgBB rate limits
      await sleep(250);
    }

    console.log("\n=== IMGBB MIGRATION REPORT ===");
    console.log(`Total products scanned: ${products.length}`);
    console.log(`Uploaded & updated in DB: ${uploaded.length}`);
    console.log(`Skipped (already HTTPS): ${skippedAlreadyRemote.length}`);
    console.log(`Failed: ${failed.length}`);

    if (uploaded.length > 0) {
      console.log("\n--- SAMPLE PUBLIC URLS ---");
      for (const item of uploaded.slice(0, 5)) {
        console.log(`  ${item.name}: ${item.url}`);
      }
    }

    if (failed.length > 0) {
      console.log("\n--- FAILED UPLOADS ---");
      for (const item of failed) {
        console.log(`  ${item.name} (${item.id}): ${item.reason}`);
      }
      process.exitCode = 1;
    }
  } finally {
    await ds.destroy();
  }
}

main().catch((err) => {
  console.error("IMGBB_MIGRATION_FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});
