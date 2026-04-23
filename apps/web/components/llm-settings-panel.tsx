"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type LlmProvider = "dashscope" | "deepseek" | "openai" | "openai-compatible" | "anthropic";
type Language = "zh" | "en";
type ThemeMode = "night" | "day";

type LlmConfigResponse = {
  ok: boolean;
  config: {
    provider: LlmProvider;
    model: string;
    baseUrl: string;
    hasApiKey: boolean;
    apiKeyMasked: string;
  };
};

type ProviderOption = {
  value: LlmProvider;
  label: string;
  hint: string;
};

type ModelOption = {
  value: string;
  label: string;
  hint: string;
};

const panelCopy = {
  en: {
    runtime: "AI runtime",
    title: "LLM Provider",
    close: "Close",
    configure: "Configure",
    currentProvider: "Current provider",
    noKey: "No API key loaded on server",
    keyPrefix: "Key on server",
    provider: "Provider",
    model: "Model",
    modelPreset: "Model preset",
    customModel: "Custom model",
    useCustomModel: "Use custom model name",
    baseUrl: "Base URL",
    apiKey: "API Key",
    keepCurrentKey: "Leave blank to keep current key",
    pasteApiKey: "Paste API key",
    loading: "Loading runtime config...",
    saved: "Runtime config saved to server memory.",
    saveFailed: "Failed to save LLM config",
    loadFailed: "Failed to load LLM config",
    save: "Save Runtime Config",
    saving: "Saving...",
    note:
      "This config is kept in server memory for now. Restarting the backend will reset it back to env values."
  },
  zh: {
    runtime: "AI 运行时",
    title: "模型供应商",
    close: "关闭",
    configure: "配置",
    currentProvider: "当前供应商",
    noKey: "服务端尚未加载 API Key",
    keyPrefix: "服务端密钥",
    provider: "供应商",
    model: "模型",
    modelPreset: "模型预设",
    customModel: "自定义模型",
    useCustomModel: "使用自定义模型名",
    baseUrl: "基础地址",
    apiKey: "API Key",
    keepCurrentKey: "留空则保留当前密钥",
    pasteApiKey: "粘贴 API Key",
    loading: "正在加载运行时配置...",
    saved: "运行时配置已保存到服务端内存。",
    saveFailed: "保存模型配置失败",
    loadFailed: "加载模型配置失败",
    save: "保存运行时配置",
    saving: "保存中...",
    note: "这份配置当前只保存在服务端内存里，后端重启后会恢复为 .env 中的默认值。"
  }
} satisfies Record<Language, Record<string, string>>;

const providerLabels = {
  en: [
    { value: "dashscope", label: "DashScope", hint: "Qwen and Alibaba ecosystem" },
    { value: "deepseek", label: "DeepSeek", hint: "DeepSeek chat and reasoning models" },
    { value: "openai", label: "OpenAI", hint: "Official OpenAI API" },
    { value: "openai-compatible", label: "OpenAI Compatible", hint: "Proxy or third-party gateway" },
    { value: "anthropic", label: "Anthropic", hint: "Claude models" }
  ],
  zh: [
    { value: "dashscope", label: "DashScope", hint: "Qwen 与阿里云生态" },
    { value: "deepseek", label: "DeepSeek", hint: "DeepSeek 对话与推理模型" },
    { value: "openai", label: "OpenAI", hint: "官方 OpenAI API" },
    { value: "openai-compatible", label: "OpenAI Compatible", hint: "代理或第三方兼容网关" },
    { value: "anthropic", label: "Anthropic", hint: "Claude 模型" }
  ]
} satisfies Record<Language, ProviderOption[]>;

const providerBaseUrls: Partial<Record<LlmProvider, string>> = {
  dashscope: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  deepseek: "https://api.deepseek.com"
};

const modelOptions = {
  en: {
    dashscope: [
      { value: "qwen-plus", label: "Qwen Plus", hint: "Balanced quality and speed" },
      { value: "qwen-turbo", label: "Qwen Turbo", hint: "Lower latency and lower cost" },
      { value: "qwen-max", label: "Qwen Max", hint: "Stronger capability tier" }
    ],
    deepseek: [
      { value: "deepseek-chat", label: "DeepSeek Chat", hint: "General chat model" },
      { value: "deepseek-reasoner", label: "DeepSeek Reasoner", hint: "Reasoning-focused model" }
    ],
    openai: [
      { value: "gpt-4o-mini", label: "GPT-4o mini", hint: "Fast and low-cost" },
      { value: "gpt-4.1-mini", label: "GPT-4.1 mini", hint: "Small but capable" },
      { value: "gpt-4.1", label: "GPT-4.1", hint: "Higher quality general model" }
    ],
    "openai-compatible": [
      { value: "gpt-4o-mini", label: "GPT-4o mini", hint: "Common compatible default" },
      { value: "deepseek-chat", label: "DeepSeek Chat", hint: "Useful for compatible gateways" },
      { value: "qwen-plus", label: "Qwen Plus", hint: "Useful for compatible gateways" }
    ],
    anthropic: [
      { value: "claude-3-5-sonnet", label: "Claude 3.5 Sonnet", hint: "Strong general model" },
      { value: "claude-3-7-sonnet", label: "Claude 3.7 Sonnet", hint: "Reasoning and coding" }
    ]
  },
  zh: {
    dashscope: [
      { value: "qwen-plus", label: "Qwen Plus", hint: "质量与速度均衡" },
      { value: "qwen-turbo", label: "Qwen Turbo", hint: "更低延迟和更低成本" },
      { value: "qwen-max", label: "Qwen Max", hint: "更高能力档位" }
    ],
    deepseek: [
      { value: "deepseek-chat", label: "DeepSeek Chat", hint: "通用对话模型" },
      { value: "deepseek-reasoner", label: "DeepSeek Reasoner", hint: "偏推理能力模型" }
    ],
    openai: [
      { value: "gpt-4o-mini", label: "GPT-4o mini", hint: "更快、更便宜" },
      { value: "gpt-4.1-mini", label: "GPT-4.1 mini", hint: "轻量但能力不错" },
      { value: "gpt-4.1", label: "GPT-4.1", hint: "更高质量的通用模型" }
    ],
    "openai-compatible": [
      { value: "gpt-4o-mini", label: "GPT-4o mini", hint: "兼容网关常见默认项" },
      { value: "deepseek-chat", label: "DeepSeek Chat", hint: "适合兼容网关转发" },
      { value: "qwen-plus", label: "Qwen Plus", hint: "适合兼容网关转发" }
    ],
    anthropic: [
      { value: "claude-3-5-sonnet", label: "Claude 3.5 Sonnet", hint: "强通用模型" },
      { value: "claude-3-7-sonnet", label: "Claude 3.7 Sonnet", hint: "推理与编码更强" }
    ]
  }
} satisfies Record<Language, Record<LlmProvider, ModelOption[]>>;

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

export default function LlmSettingsPanel({
  language,
  theme
}: {
  language: Language;
  theme: ThemeMode;
}) {
  const text = panelCopy[language];
  const providers = providerLabels[language];
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [provider, setProvider] = useState<LlmProvider>("dashscope");
  const [model, setModel] = useState("qwen-plus");
  const [useCustomModel, setUseCustomModel] = useState(false);
  const [baseUrl, setBaseUrl] = useState(providerBaseUrls.dashscope || "");
  const [apiKey, setApiKey] = useState("");
  const [maskedKey, setMaskedKey] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const availableModels = useMemo(() => modelOptions[language][provider], [language, provider]);
  const selectedModelOption = availableModels.find((item) => item.value === model);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/llm/config`);
        const data = (await response.json()) as LlmConfigResponse;

        if (!response.ok || !data.ok) {
          throw new Error(text.loadFailed);
        }

        const loadedProvider = data.config.provider;
        const loadedModels = modelOptions[language][loadedProvider];
        const matchesPreset = loadedModels.some((item) => item.value === data.config.model);

        setProvider(loadedProvider);
        setModel(data.config.model);
        setUseCustomModel(!matchesPreset);
        setBaseUrl(data.config.baseUrl || providerBaseUrls[loadedProvider] || "");
        setMaskedKey(data.config.apiKeyMasked);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : text.loadFailed);
      } finally {
        setLoading(false);
      }
    };

    void loadConfig();
  }, [language, text.loadFailed]);

  const handleProviderChange = (nextProvider: LlmProvider) => {
    const nextModels = modelOptions[language][nextProvider];
    const nextDefaultModel = nextModels[0]?.value || "";

    setProvider(nextProvider);

    if (!useCustomModel) {
      setModel(nextDefaultModel);
    }

    if (!baseUrl || baseUrl === providerBaseUrls[provider]) {
      setBaseUrl(providerBaseUrls[nextProvider] || "");
    }
  };

  const handleCustomModelToggle = (enabled: boolean) => {
    setUseCustomModel(enabled);

    if (!enabled) {
      setModel(availableModels[0]?.value || model);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${apiBaseUrl}/api/llm/config`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          provider,
          model,
          baseUrl,
          apiKey
        })
      });

      const data = (await response.json()) as LlmConfigResponse;

      if (!response.ok || !data.ok) {
        throw new Error(text.saveFailed);
      }

      setMaskedKey(data.config.apiKeyMasked);
      setBaseUrl(data.config.baseUrl || providerBaseUrls[data.config.provider] || "");
      setApiKey("");
      setMessage(text.saved);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : text.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`theme-panel rounded-[24px] border p-4 ${
        theme === "day" ? "theme-panel-day-pop" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="theme-text-subtle text-xs uppercase tracking-[0.3em]">{text.runtime}</p>
          <h4 className="mt-2 text-lg font-medium">{text.title}</h4>
        </div>
        <button
          className="theme-button rounded-full px-4 py-2 text-xs uppercase tracking-[0.2em]"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          {open ? text.close : text.configure}
        </button>
      </div>

      <div className="mt-4 space-y-3">
        <div className="theme-panel-soft rounded-[18px] border p-3">
          <p className="theme-text-subtle text-[11px] uppercase tracking-[0.24em]">
            {text.currentProvider}
          </p>
          <p className="mt-2 text-sm">{provider}</p>
          <p className="theme-text-secondary mt-1 text-xs">{model}</p>
          <p className="theme-text-subtle mt-2 text-xs">
            {maskedKey ? `${text.keyPrefix}: ${maskedKey}` : text.noKey}
          </p>
        </div>

        {open ? (
          <form className="space-y-3" onSubmit={handleSubmit}>
            <label className="block">
              <span className="theme-text-subtle mb-2 block text-[11px] uppercase tracking-[0.24em]">
                {text.provider}
              </span>
              <select
                className="radio-select w-full"
                onChange={(event) => handleProviderChange(event.target.value as LlmProvider)}
                value={provider}
              >
                {providers.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <span className="theme-text-muted mt-2 block text-xs">
                {providers.find((item) => item.value === provider)?.hint}
              </span>
            </label>

            <label className="block">
              <span className="theme-text-subtle mb-2 block text-[11px] uppercase tracking-[0.24em]">
                {text.modelPreset}
              </span>
              <select
                className="radio-select w-full"
                disabled={useCustomModel}
                onChange={(event) => setModel(event.target.value)}
                value={useCustomModel ? availableModels[0]?.value || "" : model}
              >
                {availableModels.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <span className="theme-text-muted mt-2 block text-xs">
                {selectedModelOption?.hint || availableModels[0]?.hint}
              </span>
            </label>

            <label className="flex items-center gap-3 rounded-[18px] border border-white/10 px-4 py-3">
              <input
                checked={useCustomModel}
                onChange={(event) => handleCustomModelToggle(event.target.checked)}
                type="checkbox"
              />
              <span className="theme-text-secondary text-sm">{text.useCustomModel}</span>
            </label>

            <label className="block">
              <span className="theme-text-subtle mb-2 block text-[11px] uppercase tracking-[0.24em]">
                {text.customModel}
              </span>
              <input
                className="radio-input w-full"
                disabled={!useCustomModel}
                onChange={(event) => setModel(event.target.value)}
                placeholder={availableModels[0]?.value || "model-name"}
                value={useCustomModel ? model : ""}
              />
            </label>

            <label className="block">
              <span className="theme-text-subtle mb-2 block text-[11px] uppercase tracking-[0.24em]">
                {text.baseUrl}
              </span>
              <input
                className="radio-input w-full"
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder={providerBaseUrls[provider] || "https://api.deepseek.com"}
                value={baseUrl}
              />
            </label>

            <label className="block">
              <span className="theme-text-subtle mb-2 block text-[11px] uppercase tracking-[0.24em]">
                {text.apiKey}
              </span>
              <input
                className="radio-input w-full"
                onChange={(event) => setApiKey(event.target.value)}
                placeholder={maskedKey ? text.keepCurrentKey : text.pasteApiKey}
                type="password"
                value={apiKey}
              />
            </label>

            {loading ? <p className="theme-text-muted text-xs">{text.loading}</p> : null}
            {message ? <p className="text-xs text-glow">{message}</p> : null}
            {error ? <p className="text-xs text-[#ff8a80]">{error}</p> : null}

            <button className="radio-action w-full" disabled={saving || loading} type="submit">
              {saving ? text.saving : text.save}
            </button>

            <p className="theme-text-subtle text-xs leading-6">{text.note}</p>
          </form>
        ) : null}
      </div>
    </div>
  );
}
