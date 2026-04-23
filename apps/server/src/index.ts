import Fastify from "fastify";
import cors from "@fastify/cors";
import { env } from "./config/env";
import { checkDatabaseHealth, closeDatabase } from "./db";
import { chatRequestSchema, generateChatReply } from "./chat";
import { getLlmConfig, llmConfigInputSchema, updateLlmConfig } from "./llm-config";

const app = Fastify({
  logger: env.LOG_PRETTY
    ? {
        level: env.LOG_LEVEL,
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            singleLine: false,
            translateTime: "yyyy-mm-dd HH:MM:ss.l",
            ignore: "hostname",
            hideObject: true,
            messageFormat: "{msg}"
          }
        }
      }
    : {
        level: env.LOG_LEVEL
      }
});

const formatLogContext = (context: Record<string, string | number | undefined>) => {
  return Object.entries(context)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => `${key}=${value}`)
    .join(" | ");
};

const getDatabaseTarget = () => {
  try {
    const databaseUrl = new URL(env.DATABASE_URL);

    return {
      host: databaseUrl.hostname,
      port: databaseUrl.port || "5432",
      database: databaseUrl.pathname.replace(/^\//, "") || "unknown",
      user: decodeURIComponent(databaseUrl.username) || "unknown",
      schema: env.DATABASE_SCHEMA
    };
  } catch {
    return {
      host: "unknown",
      port: "unknown",
      database: "unknown",
      user: "unknown",
      schema: env.DATABASE_SCHEMA
    };
  }
};

app.get("/health", async () => {
  const database = await checkDatabaseHealth();

  return {
    ok: true,
    app: env.APP_NAME,
    timestamp: new Date().toISOString(),
    database
  };
});

app.get("/api/db/status", async () => {
  return await checkDatabaseHealth();
});

app.get("/api/llm/config", async () => {
  return {
    ok: true,
    config: getLlmConfig()
  };
});

app.put("/api/llm/config", async (request, reply) => {
  const parsed = llmConfigInputSchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid LLM config payload",
      issues: parsed.error.flatten()
    };
  }

  const config = updateLlmConfig(parsed.data);

  return {
    ok: true,
    config
  };
});

app.post("/api/chat", async (request, reply) => {
  const parsed = chatRequestSchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid chat payload",
      issues: parsed.error.flatten()
    };
  }

  try {
    const result = await generateChatReply(parsed.data);

    return {
      ok: true,
      message: {
        role: "assistant",
        content: result.content
      },
      provider: result.provider,
      model: result.model
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Chat generation failed"
    };
  }
});

app.get("/api/scenes", async () => {
  return {
    items: [
      { id: "study", name: "Study", description: "Low-vocal, focused, stable rhythm" },
      { id: "work", name: "Work", description: "Sharper energy for daytime productivity" },
      { id: "sleep", name: "Sleep", description: "Soft, quiet, slow transitions" }
    ]
  };
});

app.post("/api/plans/preview", async () => {
  return {
    title: "Focus Session Preview",
    summary: "A 90-minute study plan with low lyric density and gentle energy ramps.",
    queue: [
      "Warm Focus Intro",
      "Quiet Loops for Reading",
      "Night Shift Soft Beats",
      "Low Vocal Study Session"
    ]
  };
});

const start = async () => {
  try {
    await app.register(cors, {
      origin: true,
      methods: ["GET", "POST", "PUT", "OPTIONS"]
    });

    const database = await checkDatabaseHealth();
    const databaseTarget = getDatabaseTarget();

    app.log.info(
      `Starting GPTDJ server | ${formatLogContext({
        app: env.APP_NAME,
        host: env.HOST,
        port: env.PORT
      })}`
    );

    app.log.info(
      `Database target configured | ${formatLogContext({
        host: databaseTarget.host,
        port: databaseTarget.port,
        database: databaseTarget.database,
        user: databaseTarget.user,
        schema: databaseTarget.schema
      })}`
    );

    if (database.ok) {
      app.log.info(
        `Database connection ready | ${formatLogContext({
          database: database.database,
          schema: database.schema,
          searchPath: database.searchPath
        })}`
      );
    } else {
      app.log.warn(
        `Database connection check failed | ${formatLogContext({
          database: database.database,
          schema: database.schema,
          searchPath: database.searchPath,
          error: database.error
        })}`
      );
    }

    const address = await app.listen({
      port: env.PORT,
      host: env.HOST
    });

    app.log.info(
      `GPTDJ server started | ${formatLogContext({
        address,
        app: env.APP_NAME,
        host: env.HOST,
        port: env.PORT
      })}`
    );
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

app.addHook("onClose", async () => {
  await closeDatabase();
});

void start();

