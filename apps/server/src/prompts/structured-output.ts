import type { PromptLanguage } from "./types";
import { loadPromptTemplate } from "./template-loader";

const structuredOutputInstructions: Record<PromptLanguage, string> = {
  en: loadPromptTemplate("structured-output/en.md"),
  zh: loadPromptTemplate("structured-output/zh.md")
};

export const getStructuredOutputInstructions = (language: PromptLanguage) => structuredOutputInstructions[language];
