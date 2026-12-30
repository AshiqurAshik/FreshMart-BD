import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { GeminiService } from "./gemini.service";
import { AiToolsService, type VerifiedProduct } from "./ai-tools.service";
import { CartsService } from "../carts/carts.service";
import {
  AiChatRequestDto,
  ConfirmCartActionDto,
  RecalculateBudgetDto,
} from "./dto/ai.dto";

const MAX_TOOL_ROUNDS = 5;

@Injectable()
export class AiService {
  constructor(
    private readonly geminiService: GeminiService,
    private readonly aiToolsService: AiToolsService,
    private readonly cartsService: CartsService,
  ) {}

  getStatus() {
    const enabled = this.geminiService.isEnabled();
    const configured = this.geminiService.isConfigured();
    return {
      enabled,
      available: enabled && configured,
      assistant_name: "FreshMart AI",
    };
  }

  async chat(dto: AiChatRequestDto, userId: string | null) {
    if (!this.geminiService.isEnabled()) {
      throw new ServiceUnavailableException(
        "FreshMart AI is currently disabled.",
      );
    }

    const ctx = this.aiToolsService.createExecutionContext(userId);

    const historyTurns = (dto.history ?? []).slice(-12).map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const contextLines: string[] = [];
    if (userId) {
      contextLines.push("Customer is authenticated.");
    } else {
      contextLines.push("Customer is browsing as a guest.");
    }
    if (dto.context?.current_page) {
      contextLines.push(`Current page: ${dto.context.current_page}`);
    }
    if (dto.context?.current_product_id) {
      contextLines.push(
        `Viewing product_id: ${dto.context.current_product_id}`,
      );
    }

    const userPrompt =
      contextLines.length > 0
        ? `[Context: ${contextLines.join(" | ")}]\n${dto.message}`
        : dto.message;

    const contents: unknown[] = [
      ...historyTurns,
      { role: "user", parts: [{ text: userPrompt }] },
    ];

    let finalText = "";

    try {
      for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
        const response = await this.geminiService.generateWithTimeout(contents);
        const functionCalls = response.functionCalls ?? [];

        if (functionCalls.length === 0) {
          finalText = (response.text || "").trim();
          break;
        }

        // Preserve model turn including tool calls
        const modelContent = response.candidates?.[0]?.content;
        if (modelContent) {
          contents.push(modelContent);
        }

        const responseParts: unknown[] = [];
        for (const call of functionCalls) {
          const toolName = String(call.name || "");
          const toolArgs = (call.args ?? {}) as Record<string, unknown>;
          const toolResult = await this.aiToolsService.executeTool(
            toolName,
            toolArgs,
            ctx,
          );
          responseParts.push({
            functionResponse: {
              name: toolName,
              response: { result: toolResult },
            },
          });
        }

        contents.push({ role: "user", parts: responseParts });
      }

      if (!finalText) {
        finalText =
          ctx.collectedProducts.size > 0
            ? "Here are the real FreshMart BD products I found for you."
            : "I'm ready to help you shop at FreshMart BD. Could you share a bit more about what you need or your budget?";
      }
    } catch (error: any) {
      const msg = String(error?.message || "");
      const status = Number(error?.status || error?.statusCode || 0);

      if (msg === "AI_REQUEST_TIMEOUT") {
        throw new ServiceUnavailableException(
          "FreshMart AI took too long to respond. Please try again.",
        );
      }
      if (status === 429 || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        throw new ServiceUnavailableException(
          "FreshMart AI is experiencing high demand right now. Please try again in a moment.",
        );
      }
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      throw new ServiceUnavailableException(
        "FreshMart AI is temporarily unavailable. Please try again shortly.",
      );
    }

    const products: VerifiedProduct[] = Array.from(
      ctx.collectedProducts.values(),
    ).slice(0, 12);

    return {
      reply: finalText,
      products,
      pairings: ctx.collectedPairings.slice(0, 8),
      budget_plan: ctx.budgetPlan,
      pending_cart_action: ctx.pendingCartAction,
      pending_preference_action: ctx.pendingPreferenceAction,
    };
  }

  async recalculateBudget(dto: RecalculateBudgetDto) {
    if (!dto.budget || dto.budget <= 0) {
      throw new BadRequestException("Budget must be greater than zero.");
    }
    return await this.aiToolsService.computeVerifiedBudgetPlan(
      dto.budget,
      dto.items,
    );
  }

  async confirmCartAction(userId: string, dto: ConfirmCartActionDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException("No products provided to add to cart.");
    }

    const added: Array<{ product_id: string; quantity: number }> = [];
    const failed: Array<{ product_id: string; message: string }> = [];

    for (const item of dto.items) {
      try {
        await this.cartsService.addToCart(userId, {
          product_id: item.product_id,
          quantity: item.quantity,
        });
        added.push({ product_id: item.product_id, quantity: item.quantity });
      } catch (err: any) {
        failed.push({
          product_id: item.product_id,
          message:
            typeof err?.message === "string"
              ? err.message
              : "Could not add this product to cart.",
        });
      }
    }

    const cart = await this.cartsService.getCart(userId);
    return {
      added,
      failed,
      cart,
    };
  }
}
