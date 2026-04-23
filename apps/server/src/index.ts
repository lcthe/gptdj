import Fastify from "fastify";
import { env } from "./config/env";

const app = Fastify({
  logger: true
});

app.get("/health", async () => {
  return {
    ok: true,
    app: env.APP_NAME,
    timestamp: new Date().toISOString()
  };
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
    await app.listen({
      port: env.PORT,
      host: env.HOST
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

void start();

