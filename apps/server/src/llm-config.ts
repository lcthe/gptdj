import { z } from "zod";
import { env } from "./config/env";

const llmProviderSchema = z.enum([
  "dashscope",
  "deepseek",
  "openai",
  "openai-compatible",
  "anthropic"
]);

export type LlmProvider = z.infer<typeof llmProviderSchema>;

const providerBaseUrls: Partial<Record<LlmProvider, string>> = {
  dashscope: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  deepseek: "https://api.deepseek.com",
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1"
};

type LlmConfigState = {
  provider: LlmProvider;
  model: string;
  baseUrl?: string;
  apiKey?: string;
};

let llmConfig: LlmConfigState = {
  provider: llmProviderSchema.catch("deepseek").parse(env.LLM_PROVIDER),
  model: env.LLM_MODEL,
  baseUrl:
    env.LLM_BASE_URL ||
    providerBaseUrls[llmProviderSchema.catch("deepseek").parse(env.LLM_PROVIDER)] ||
    undefined,
  apiKey: env.LLM_API_KEY || env.DEEPSEEK_API_KEY || env.DASHSCOPE_API_KEY || undefined
};

export const getResolvedLlmConfig = () => {
  return {
    provider: llmConfig.provider,
    model: llmConfig.model,
    baseUrl: llmConfig.baseUrl || providerBaseUrls[llmConfig.provider] || "",
    apiKey: llmConfig.apiKey || "",
    hasApiKey: Boolean(llmConfig.apiKey)
  };
};
