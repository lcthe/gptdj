import { readFileSync } from "node:fs";
import path from "node:path";

const readTemplate = (relativePath: string) => {
  const candidates = [
    path.resolve(process.cwd(), "src", "prompts", "templates", relativePath),
    path.resolve(process.cwd(), "apps", "server", "src", "prompts", "templates", relativePath),
    path.resolve(__dirname, "templates", relativePath)
  ];

  for (const candidate of candidates) {
    try {
      return readFileSync(candidate, "utf8").trim();
    } catch {
      // Try next candidate.
    }
  }

  throw new Error(`Prompt template not found: ${relativePath}`);
};

export const loadPromptTemplate = (relativePath: string) => readTemplate(relativePath);
