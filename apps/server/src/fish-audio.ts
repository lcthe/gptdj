import { env } from "./config/env";

type FishVoiceSummary = {
  id: string;
  title: string;
  languages: string[];
  visibility: string;
  author: string;
};

type FishBackend = "speech-1.5" | "speech-1.6" | "agent-x0" | "s1" | "s1-mini";

type FishModelEntity = {
  _id: string;
  type: "svc" | "tts";
  title: string;
  state: "created" | "training" | "trained" | "failed";
  visibility: "public" | "unlist" | "private";
  author?: {
    nickname?: string;
  };
  languages?: string[];
};

type FishAudioClientInstance = {
  textToSpeech: {
    convert: (
      request: {
        text: string;
        reference_id?: string;
        format?: "mp3";
        normalize?: boolean;
      },
      backend?: FishBackend
    ) => Promise<ReadableStream<Uint8Array>>;
  };
  voices: {
    search: (request?: {
      self?: boolean;
      page_size?: number;
      language?: string;
    }) => Promise<{
      items: FishModelEntity[];
    }>;
  };
};

type FishAudioSdkModule = {
  FishAudioClient: new (options: { apiKey: string; baseUrl?: string }) => FishAudioClientInstance;
  FishAudioError: new (options?: { message?: string; statusCode?: number; body?: unknown }) => Error & {
    statusCode?: number;
    body?: unknown;
  };
  FishAudioTimeoutError: new (message: string) => Error;
};

const DEFAULT_FISH_AUDIO_MODEL = "s2-pro";
const DEFAULT_FISH_AUDIO_BASE_URL = "https://api.fish.audio";

let fishAudioSdkModulePromise: Promise<FishAudioSdkModule> | null = null;
let fishAudioClient: FishAudioClientInstance | null = null;

const getFishAudioBaseUrl = () => env.FISH_AUDIO_BASE_URL || DEFAULT_FISH_AUDIO_BASE_URL;

const getFishAudioSdk = async () => {
  if (!fishAudioSdkModulePromise) {
    fishAudioSdkModulePromise = import("fish-audio") as Promise<FishAudioSdkModule>;
  }

  return fishAudioSdkModulePromise;
};

const getFishAudioClient = async () => {
  if (!env.FISH_AUDIO_API_KEY) {
    throw new Error("Fish Audio API key is not configured");
  }

  if (!fishAudioClient) {
    const sdk = await getFishAudioSdk();

    fishAudioClient = new sdk.FishAudioClient({
      apiKey: env.FISH_AUDIO_API_KEY,
      baseUrl: getFishAudioBaseUrl()
    });
  }

  return fishAudioClient;
};

const stringifyFishBody = (body: unknown) => {
  if (!body) {
    return "";
  }

  if (typeof body === "string") {
    return body.trim();
  }

  if (typeof body === "object") {
    const payload = body as {
      message?: string;
      error?: string;
      detail?: string;
    };

    if (payload.message || payload.error || payload.detail) {
      return payload.message || payload.error || payload.detail || "";
    }
  }

  try {
    return JSON.stringify(body);
  } catch {
    return "";
  }
};

const formatFishAudioError = async (error: unknown) => {
  const sdk = await getFishAudioSdk().catch(() => null);

  if (sdk && error instanceof sdk.FishAudioTimeoutError) {
    return `Unable to reach Fish Audio API at ${getFishAudioBaseUrl()} (request timed out)`;
  }

  if (sdk && error instanceof sdk.FishAudioError) {
    const bodyMessage = stringifyFishBody(error.body);

    if (error.message?.includes("fetch failed")) {
      return `Unable to reach Fish Audio API at ${getFishAudioBaseUrl()} (${error.message})`;
    }

    if (error.statusCode) {
      return bodyMessage
        ? `Fish Audio request failed with status ${error.statusCode}: ${bodyMessage}`
        : `Fish Audio request failed with status ${error.statusCode}`;
    }

    if (bodyMessage) {
      return bodyMessage;
    }

    return error.message || "Fish Audio request failed";
  }

  if (error instanceof Error) {
    const cause = error as Error & {
      cause?: {
        code?: string;
        message?: string;
      };
    };

    if (cause.cause?.code === "UND_ERR_CONNECT_TIMEOUT") {
      return `Unable to reach Fish Audio API at ${getFishAudioBaseUrl()} (connection timed out)`;
    }

    return cause.cause?.message
      ? `Unable to reach Fish Audio API at ${getFishAudioBaseUrl()} (${cause.cause.message})`
      : error.message;
  }

  return "Fish Audio request failed";
};

const normalizeVoice = (voice: FishModelEntity): FishVoiceSummary => ({
  id: voice._id,
  title: voice.title,
  languages: voice.languages || [],
  visibility: voice.visibility,
  author: voice.author?.nickname || ""
});

const pickVoiceByLanguage = (voices: FishModelEntity[], language?: string) => {
  const trainedTtsVoices = voices.filter((voice) => voice.type === "tts" && voice.state === "trained");

  if (!language) {
    return trainedTtsVoices[0] || null;
  }

  const normalizedLanguage = language.toLowerCase();

  return (
    trainedTtsVoices.find((voice) =>
      (voice.languages || []).some((item: string) => item.toLowerCase().startsWith(normalizedLanguage))
    ) ||
    trainedTtsVoices[0] ||
    null
  );
};

const readStreamToBuffer = async (stream: ReadableStream<Uint8Array>) => {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];

  while (true) {
    const { value, done } = await reader.read();

    if (done) {
      break;
    }

    if (value) {
      chunks.push(value);
    }
  }

  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
};

export const isFishAudioConfigured = () => Boolean(env.FISH_AUDIO_API_KEY);

export const getFishAudioModel = () => env.FISH_AUDIO_MODEL || DEFAULT_FISH_AUDIO_MODEL;

export const hasFishAudioReferenceId = () => Boolean(env.FISH_AUDIO_REFERENCE_ID);

export const getFishAudioBase = () => getFishAudioBaseUrl();

export const listFishAudioVoices = async (language?: string): Promise<FishVoiceSummary[]> => {
  try {
    const client = await getFishAudioClient();
    const ownVoices = await client.voices.search({
      self: true,
      page_size: 20,
      language: language || undefined
    });

    if (ownVoices.items.length > 0) {
      return ownVoices.items.map(normalizeVoice);
    }

    const publicVoices = await client.voices.search({
      page_size: 20,
      language: language || undefined
    });

    return publicVoices.items.map(normalizeVoice);
  } catch (error) {
    throw new Error(await formatFishAudioError(error));
  }
};

export const resolveFishAudioReferenceId = async (language?: string) => {
  if (env.FISH_AUDIO_REFERENCE_ID) {
    return env.FISH_AUDIO_REFERENCE_ID;
  }

  try {
    const client = await getFishAudioClient();
    const ownVoices = await client.voices.search({
      self: true,
      page_size: 20,
      language: language || undefined
    });
    const ownVoice = pickVoiceByLanguage(ownVoices.items, language);

    if (ownVoice?._id) {
      return ownVoice._id;
    }

    const publicVoices = await client.voices.search({
      page_size: 20,
      language: language || undefined
    });
    const publicVoice = pickVoiceByLanguage(publicVoices.items, language);

    return publicVoice?._id || "";
  } catch (error) {
    throw new Error(await formatFishAudioError(error));
  }
};

export const synthesizeFishAudioSpeech = async (input: {
  text: string;
  language?: string;
  referenceId?: string;
}) => {
  try {
    const client = await getFishAudioClient();
    const referenceId = input.referenceId || (await resolveFishAudioReferenceId(input.language));
    const audioStream = await client.textToSpeech.convert(
      {
        text: input.text,
        format: "mp3",
        normalize: true,
        ...(referenceId ? { reference_id: referenceId } : {})
      },
      getFishAudioModel() as FishBackend
    );

    return {
      audioBuffer: await readStreamToBuffer(audioStream),
      referenceId,
      model: getFishAudioModel(),
      contentType: "audio/mpeg"
    };
  } catch (error) {
    throw new Error(await formatFishAudioError(error));
  }
};
