import {
  isURL,
  registerDecorator,
  ValidationOptions,
} from "class-validator";

const LOCAL_PRODUCT_IMAGE_URL_REGEX =
  /^\/images\/products\/[a-zA-Z0-9][a-zA-Z0-9_-]*\.(jpe?g|png|webp)$/;

export function isValidProductImageUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return false;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("data:") ||
    lower.startsWith("blob:") ||
    lower.startsWith("javascript:") ||
    lower.startsWith("file:") ||
    trimmed.startsWith("//") ||
    trimmed.includes("..") ||
    trimmed.includes("\\")
  ) {
    return false;
  }

  if (LOCAL_PRODUCT_IMAGE_URL_REGEX.test(trimmed)) {
    return true;
  }

  return isURL(trimmed, {
    protocols: ["http", "https"],
    require_protocol: true,
    require_tld: true,
  });
}

export function isValidPublicHttpsImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500 || !trimmed.startsWith("https://")) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

export function IsValidProductImageUrl(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: "isValidProductImageUrl",
      target: object.constructor,
      propertyName,
      options: {
        message:
          "image_url must be a safe /images/products/<filename> path or a valid http(s) URL (Base64 and Blob URLs are not allowed).",
        ...validationOptions,
      },
      validator: {
        validate(value: unknown) {
          return isValidProductImageUrl(value);
        },
      },
    });
  };
}
