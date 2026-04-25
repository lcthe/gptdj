import type { PromptLanguage } from "./types";
import { loadPromptTemplate } from "./template-loader";

const systemPrompts: Record<PromptLanguage, string> = {
  en: loadPromptTemplate("system/en.md"),
  zh: loadPromptTemplate("system/zh.md")
};

export const getSystemPrompt = (language: PromptLanguage) => systemPrompts[language];
