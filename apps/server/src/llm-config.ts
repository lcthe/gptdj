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

const llmConfigSchema = z.object({
  provider: llmProviderSchema,
  model: z.string().min(1).max(100),
  baseUrl: z.string().url().optional().or(z.literal("")),
  apiKey: z.string().min(1).optional().or(z.literal(""))
});

type LlmConfigState = {
  provider: LlmProvider;
  model: string;
  baseUrl?: string;
  apiKey?: string;
};

let llmConfig: LlmConfigState = {
  provider: llmProviderSchema.catch("dashscope").parse(env.LLM_PROVIDER),
  model: env.LLM_MODEL,
  baseUrl:
    env.LLM_BASE_URL ||
    providerBaseUrls[llmProviderSchema.catch("dashscope").parse(env.LLM_PROVIDER)] ||
    undefined,
  apiKey: env.LLM_API_KEY || env.DASHSCOPE_API_KEY || undefined
};

const maskApiKey = (value?: string) => {
  if (!value) {
    return "";
  }

  if (value.length <= 8) {
    return "*".repeat(value.length);
  }

  return `${value.slice(0, 4)}${"*".repeat(Math.max(4, value.length - 8))}${value.slice(-4)}`;
};

export const llmConfigInputSchema = llmConfigSchema;
export { providerBaseUrls };

export const getLlmConfig = () => {
  return {
    provider: llmConfig.provider,
    model: llmConfig.model,
    baseUrl: llmConfig.baseUrl || "",
    hasApiKey: Boolean(llmConfig.apiKey),
    apiKeyMasked: maskApiKey(llmConfig.apiKey)
  };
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

export const updateLlmConfig = (input: unknown) => {
  const parsed = llmConfigInputSchema.parse(input);

  llmConfig = {
    provider: parsed.provider,
    model: parsed.model,
    baseUrl: parsed.baseUrl || providerBaseUrls[parsed.provider] || undefined,
    apiKey: parsed.apiKey || llmConfig.apiKey
  };

  return getLlmConfig();
};
