import { buildLibraryPrompt } from "./library-context";
import { getStructuredOutputInstructions } from "./structured-output";
import { getSystemPrompt } from "./system-prompt";
import type { PromptRequest } from "./types";

export const buildChatSystemPrompt = (request: PromptRequest) => {
  return [getSystemPrompt(request.language), buildLibraryPrompt(request), getStructuredOutputInstructions(request.language)]
    .filter(Boolean)
    .join("\n\n");
};
