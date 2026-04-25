import type { PromptLanguage } from "./types";
import { loadPromptTemplate } from "./template-loader";

const memoryProfilePrompts: Record<PromptLanguage, string> = {
  en: loadPromptTemplate("memory-profile/en.md"),
  zh: loadPromptTemplate("memory-profile/zh.md")
};

export const getMemoryProfilePrompt = (language: PromptLanguage) => memoryProfilePrompts[language];
