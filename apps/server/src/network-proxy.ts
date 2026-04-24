import { env } from "./config/env";

let proxyConfigured = false;

type ProxyStatus = {
  enabled: boolean;
  configured: boolean;
  url: string;
  reason?: string;
};

const currentProxyUrl = () => env.SERVER_PROXY_URL || "";

export const configureNetworkProxy = async (): Promise<ProxyStatus> => {
  if (!env.SERVER_PROXY_ENABLED) {
    return {
      enabled: false,
      configured: false,
      url: currentProxyUrl()
    };
  }

  if (!env.SERVER_PROXY_URL) {
    return {
      enabled: true,
      configured: false,
      url: "",
      reason: "SERVER_PROXY_URL is empty"
    };
  }

  if (proxyConfigured) {
    return {
      enabled: true,
      configured: true,
      url: currentProxyUrl()
    };
  }

  try {
    const { ProxyAgent, setGlobalDispatcher } = await import("undici");
    const agent = new ProxyAgent(env.SERVER_PROXY_URL);

    setGlobalDispatcher(agent);
    process.env.HTTP_PROXY = env.SERVER_PROXY_URL;
    process.env.HTTPS_PROXY = env.SERVER_PROXY_URL;
    proxyConfigured = true;

    return {
      enabled: true,
      configured: true,
      url: env.SERVER_PROXY_URL
    };
  } catch (error) {
    return {
      enabled: true,
      configured: false,
      url: env.SERVER_PROXY_URL,
      reason: error instanceof Error ? error.message : "Failed to initialize proxy dispatcher"
    };
  }
};
