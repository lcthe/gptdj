import { config } from "dotenv";
import { z } from "zod";

config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default("0.0.0.0"),
  APP_NAME: z.string().default("GPTDJ API"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/gptdj"),
  DASHSCOPE_API_KEY: z.string().optional()
});

export const env = envSchema.parse(process.env);

