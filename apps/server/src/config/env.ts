import { config } from "dotenv";
import { z } from "zod";

config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default("0.0.0.0"),
  APP_NAME: z.string().default("GPTDJ API"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  LOG_PRETTY: z
    .union([z.boolean(), z.string()])
    .transform((value) => {
      if (typeof value === "boolean") {
        return value;
      }

      return value.toLowerCase() === "true";
    })
    .default(true),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/gptdj"),
  DATABASE_SCHEMA: z.string().default("gptdj"),
  LLM_PROVIDER: z.string().default("deepseek"),
  LLM_MODEL: z.string().default("deepseek-chat"),
  LLM_BASE_URL: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  DEEPSEEK_API_KEY: z.string().optional(),
  DASHSCOPE_API_KEY: z.string().optional(),
  SERVER_PROXY_ENABLED: z
    .union([z.boolean(), z.string()])
    .transform((value) => {
      if (typeof value === "boolean") {
        return value;
      }

      return value.toLowerCase() === "true";
    })
    .default(false),
  SERVER_PROXY_URL: z.string().url().optional(),
  FISH_AUDIO_API_KEY: z.string().optional(),
  FISH_AUDIO_BASE_URL: z.string().url().optional(),
  FISH_AUDIO_REFERENCE_ID: z.string().optional(),
  FISH_AUDIO_MODEL: z.string().optional()
});

export const env = envSchema.parse(process.env);
