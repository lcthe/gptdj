import type { Language } from "../types/app";

export const formatClockTime = (date: Date) => {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
};

export const formatClockWeekday = (date: Date, language: Language) => {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-US", {
    weekday: "long"
  }).format(date);
};

export const formatClockDate = (date: Date, language: Language) => {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
};
