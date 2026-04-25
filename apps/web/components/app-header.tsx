"use client";

import type { ReactNode } from "react";
import type { Language, ThemeMode } from "../types/app";

type AppHeaderProps = {
  accountSlot: ReactNode;
  darkLabel: string;
  language: Language;
  lightLabel: string;
  onlineLabel: string;
  onSetLanguage: (language: Language) => void;
  onSetTheme: (theme: ThemeMode) => void;
  theme: ThemeMode;
  title: string;
  zhLabel: string;
};

export function AppHeader({
  accountSlot,
  darkLabel,
  language,
  lightLabel,
  onlineLabel,
  onSetLanguage,
  onSetTheme,
  theme,
  title,
  zhLabel
}: AppHeaderProps) {
  return (
    <header className="theme-divider px-4 py-4 sm:px-6 lg:px-8">
      <div className="gptdj-header-bar flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="gptdj-header-brand flex items-center gap-4">
          <div>
            <div className="gptdj-header-title flex items-center gap-3">
              <h1 className="font-display text-3xl tracking-[0.12em] sm:text-4xl">{title}</h1>
              <span className="theme-chip rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.35em]">{onlineLabel}</span>
            </div>
          </div>
        </div>

        <div className="gptdj-header-controls flex flex-wrap items-center gap-3">
          <div className="theme-switch flex items-center gap-2 rounded-full border px-2 py-2">
            <button
              className={`theme-toggle-btn rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] ${
                language === "zh" ? "theme-toggle-btn-active" : ""
              }`}
              onClick={() => onSetLanguage("zh")}
              type="button"
            >
              {zhLabel}
            </button>
            <button
              className={`theme-toggle-btn rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] ${
                language === "en" ? "theme-toggle-btn-active" : ""
              }`}
              onClick={() => onSetLanguage("en")}
              type="button"
            >
              EN
            </button>
          </div>

          <div className="theme-switch flex items-center gap-2 rounded-full border px-2 py-2">
            <button
              className={`theme-toggle-btn rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] ${
                theme === "night" ? "theme-toggle-btn-active" : ""
              }`}
              onClick={() => onSetTheme("night")}
              type="button"
            >
              {darkLabel}
            </button>
            <button
              className={`theme-toggle-btn rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] ${
                theme === "day" ? "theme-toggle-btn-active" : ""
              }`}
              onClick={() => onSetTheme("day")}
              type="button"
            >
              {lightLabel}
            </button>
          </div>

          {accountSlot}
        </div>
      </div>
    </header>
  );
}
