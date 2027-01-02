import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { Request, Response, NextFunction } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { join } from "path";
import { existsSync } from "fs";

export function setupApp(app: NestExpressApplication) {
  const uploadsDir = join(process.cwd(), "uploads");
  if (existsSync(uploadsDir)) {
    app.useStaticAssets(uploadsDir, {
      prefix: "/uploads/",
    });
  }

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set("trust proxy", 1);

  // Return 204 for favicon requests so browsers don't trigger unnecessary 404s
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.url === "/favicon.ico" || req.url === "/favicon.png") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://cdnjs.cloudflare.com",
          ],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://cdnjs.cloudflare.com",
            "https://fonts.googleapis.com",
          ],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "validator.swagger.io", "https:"],
          connectSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  // 1. Logger
  app.use((req: Request, res: Response, next: NextFunction) => {
    const now = new Date().toISOString().replace("T", " ").replace(/\..+/, "");
    console.log(`[HTTP] [${now}] ${req.method} ${req.originalUrl}`);
    next();
  });

  // 2. Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle("KDex API")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api", app, document, {
    customCssUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui.min.css",
    customJs: [
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui-bundle.js",
      "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui-standalone-preset.js",
    ],
  });

  // 3. Cookie Parser
  const cookieSecret =
    process.env.COOKIE_SECRET || "freshmart_cookie_secret_key_2026";
  app.use(cookieParser(cookieSecret));

  // 4. CORS Configuration
  const allowedOrigins = Array.from(
    new Set(
      [
        process.env.FRONTEND_URL || "http://localhost:3000",
        ...(process.env.CORS_ORIGINS
          ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim())
          : []),
      ]
        .filter(Boolean)
        .map((origin) => origin.replace(/\/+$/, "")),
    ),
  );

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Accept",
      "X-Requested-With",
      "x-csrf-token",
    ],
    maxAge: 86400,
  });
}

// Cached serverless application instance/promise for warm container reuse
let cachedServerPromise: Promise<any> | null = null;

export async function bootstrapServer(): Promise<any> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
    logger: ["error", "warn", "log"],
  });
  setupApp(app);
  await app.init();
  return app.getHttpAdapter().getInstance();
}

// Vercel serverless function default export
export default async function handler(req: any, res: any) {
  if (req.url === "/favicon.ico" || req.url === "/favicon.png") {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    if (!cachedServerPromise) {
      cachedServerPromise = bootstrapServer().catch((err) => {
        cachedServerPromise = null;
        throw err;
      });
    }

    const server = await cachedServerPromise;
    return server(req, res);
  } catch (err) {
    console.error("[Serverless Bootstrap Error]", err);
    if (!res.headersSent) {
      const message =
        err instanceof Error ? err.message : "Internal server error";
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          statusCode: 500,
          message: "Failed to initialize FreshMart BD backend",
          error:
            process.env.NODE_ENV === "production"
              ? "Internal Server Error"
              : message,
        }),
      );
    }
  }
}

// Traditional standalone HTTP listener for local development
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  setupApp(app);
  const port = parseInt(process.env.PORT || "5001", 10);
  await app.listen(port);
  console.log(`FreshMartBD backend is running on http://localhost:${port}`);
}

// Only launch traditional HTTP listener when executed directly and not in Vercel serverless environment
if (require.main === module && !process.env.VERCEL) {
  bootstrap();
}
