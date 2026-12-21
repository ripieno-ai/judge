import { logger } from "./logger.js";
import { model } from "./model.js";

export async function ask(conversationId: string, prompt: string) {
  try {
    return await model.complete([{ role: "user", content: prompt }]);
  } catch (error) {
    logger.error("ask failed", { conversationId, error: (error as Error).name });
    throw error;
  }
}
