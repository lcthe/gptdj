"use client";

import { useEffect, useRef, useState } from "react";
import { composeAssistantReply } from "../lib/chat";
import type { Language } from "../types/app";
import type { ChatApiResponse, ChatSuggestionTrack, ChatUiMessage } from "../types/chat";
import type { QueueItem } from "../types/player";

type UseChatOptions = {
  apiBaseUrl: string;
  chatErrorMessage: string;
  createMessage: (
    role: "user" | "assistant",
    language: Language,
    body: string,
    id: string,
    suggestions?: ChatSuggestionTrack[]
  ) => ChatUiMessage;
  getHeaders: () => Record<string, string>;
  initialMessages: ChatUiMessage[];
  language: Language;
  libraryContext: {
    currentPlaybackTime: string;
    currentTrack?: {
      artist: string;
      duration: string;
      isPlaying: boolean;
      title: string;
    };
    queue: QueueItem[];
  };
  onApplyAssistantPlan: (plan: ChatApiResponse["plan"], language: Language) => void;
  sendingMessage: ChatUiMessage;
  storageKeyTtsAuto: string;
};

export function useChat({
  apiBaseUrl,
  chatErrorMessage,
  createMessage,
  getHeaders,
  initialMessages,
  language,
  libraryContext,
  onApplyAssistantPlan,
  sendingMessage,
  storageKeyTtsAuto
}: UseChatOptions) {
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAudioUrlRef = useRef("");
  const [chatMessages, setChatMessages] = useState<ChatUiMessage[]>(initialMessages);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatStarted, setChatStarted] = useState(false);
  const [ttsAutoEnabled, setTtsAutoEnabled] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState("");
  const [loadingVoiceMessageId, setLoadingVoiceMessageId] = useState("");

  useEffect(() => {
    const savedTtsAuto = window.localStorage.getItem(storageKeyTtsAuto);

    if (savedTtsAuto === "true") {
      setTtsAutoEnabled(true);
    }
  }, [storageKeyTtsAuto]);

  useEffect(() => {
    if (!chatStarted) {
      setChatMessages(initialMessages);
    }
  }, [chatStarted, initialMessages]);

  useEffect(() => {
    window.localStorage.setItem(storageKeyTtsAuto, String(ttsAutoEnabled));
  }, [storageKeyTtsAuto, ttsAutoEnabled]);

  const canUseSpeechSynthesis = typeof window !== "undefined" && "speechSynthesis" in window;

  const stopSpeaking = () => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current = null;
    }

    if (ttsAudioUrlRef.current) {
      URL.revokeObjectURL(ttsAudioUrlRef.current);
      ttsAudioUrlRef.current = "";
    }

    if (!canUseSpeechSynthesis) {
      setLoadingVoiceMessageId("");
      setSpeakingMessageId("");
      return;
    }

    window.speechSynthesis.cancel();
    setLoadingVoiceMessageId("");
    setSpeakingMessageId("");
  };

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const speakAssistantMessage = async (message: ChatUiMessage) => {
    if (message.role !== "assistant" || !message.body.trim()) {
      return;
    }

    if (speakingMessageId === message.id) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    setLoadingVoiceMessageId(message.id);

    try {
      const response = await fetch(`${apiBaseUrl}/api/tts/speak`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: message.body,
          language
        })
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        ttsAudioRef.current = audio;
        ttsAudioUrlRef.current = audioUrl;
        audio.onplay = () => {
          setLoadingVoiceMessageId("");
          setSpeakingMessageId(message.id);
        };
        audio.onended = () => {
          if (ttsAudioUrlRef.current) {
            URL.revokeObjectURL(ttsAudioUrlRef.current);
            ttsAudioUrlRef.current = "";
          }
          ttsAudioRef.current = null;
          setLoadingVoiceMessageId((current) => (current === message.id ? "" : current));
          setSpeakingMessageId((current) => (current === message.id ? "" : current));
        };
        audio.onerror = () => {
          if (ttsAudioUrlRef.current) {
            URL.revokeObjectURL(ttsAudioUrlRef.current);
            ttsAudioUrlRef.current = "";
          }
          ttsAudioRef.current = null;
          setLoadingVoiceMessageId((current) => (current === message.id ? "" : current));
          setSpeakingMessageId((current) => (current === message.id ? "" : current));
        };
        await audio.play();
        return;
      }
    } catch {
      // Fall through to browser speech synthesis.
    }

    if (!canUseSpeechSynthesis) {
      setLoadingVoiceMessageId("");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(message.body);
    utterance.lang = language === "zh" ? "zh-CN" : "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onstart = () => {
      setLoadingVoiceMessageId("");
      setSpeakingMessageId(message.id);
    };
    utterance.onend = () => {
      setLoadingVoiceMessageId((current) => (current === message.id ? "" : current));
      setSpeakingMessageId((current) => (current === message.id ? "" : current));
    };
    utterance.onerror = () => {
      setLoadingVoiceMessageId((current) => (current === message.id ? "" : current));
      setSpeakingMessageId((current) => (current === message.id ? "" : current));
    };

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (!ttsAutoEnabled || !chatStarted || isSending) {
      return;
    }

    const latestMessage = chatMessages[chatMessages.length - 1];

    if (!latestMessage || latestMessage.role !== "assistant" || latestMessage.id === speakingMessageId) {
      return;
    }

    void speakAssistantMessage(latestMessage);
  }, [chatMessages, chatStarted, isSending, speakingMessageId, ttsAutoEnabled]);

  const submitChat = async () => {
    const trimmedInput = chatInput.trim();

    if (!trimmedInput || isSending) {
      return;
    }

    const nextUserMessage = createMessage("user", language, trimmedInput, `user-${Date.now()}`);
    const nextMessages = [...chatMessages, nextUserMessage];

    setChatStarted(true);
    setChatMessages(nextMessages);
    setChatInput("");
    setChatError("");
    setIsSending(true);

    try {
      const response = await fetch(`${apiBaseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders()
        },
        body: JSON.stringify({
          language,
          libraryContext: {
            currentQueue: libraryContext.queue.map((item) => ({
              title: item.title,
              artist: item.artist,
              duration: item.duration,
              state: item.state
            })),
            currentPlayback: libraryContext.currentTrack
              ? {
                  title: libraryContext.currentTrack.title,
                  artist: libraryContext.currentTrack.artist,
                  duration: libraryContext.currentTrack.duration,
                  isPlaying: libraryContext.currentTrack.isPlaying,
                  currentTime: libraryContext.currentPlaybackTime
                }
              : undefined
          },
          messages: nextMessages.map((item) => ({
            role: item.role,
            content: item.body
          }))
        })
      });

      const data = (await response.json()) as ChatApiResponse;

      if (!response.ok || !data.ok || !data.message?.content) {
        throw new Error(data.error || chatErrorMessage);
      }

      setChatMessages((current) => [
        ...current,
        createMessage(
          "assistant",
          language,
          composeAssistantReply(language, data.message!.content, data.plan),
          `assistant-${Date.now()}`,
          data.suggestions || undefined
        )
      ]);

      if (data.plan?.tracks.length) {
        onApplyAssistantPlan(data.plan, language);
      }
    } catch (error) {
      setChatError(error instanceof Error ? error.message : chatErrorMessage);
    } finally {
      setIsSending(false);
    }
  };

  return {
    chatError,
    chatInput,
    chatMessages,
    chatStarted,
    isSending,
    sendingMessage,
    setChatInput,
    setChatMessages,
    loadingVoiceMessageId,
    speakingMessageId,
    speakAssistantMessage,
    submitChat,
    ttsAutoEnabled,
    setTtsAutoEnabled
  };
}
