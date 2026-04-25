"use client";

import type { ChangeEventHandler, FormEventHandler, RefObject } from "react";

type ChatRole = "user" | "assistant";

type ChatUiMessage = {
  id: string;
  role: ChatRole;
  meta: string;
  body: string;
  time: string;
  avatar: string;
};

type ChatPanelProps = {
  chatError: string;
  chatInput: string;
  chatMessages: ChatUiMessage[];
  chatStageRef: RefObject<HTMLDivElement>;
  historyHintText: string;
  inputPlaceholder: string;
  isSending: boolean;
  onChangeChatInput: ChangeEventHandler<HTMLTextAreaElement>;
  onSubmitChat: FormEventHandler<HTMLFormElement>;
  onToggleTtsAuto: () => void;
  onVoiceAction: (message: ChatUiMessage) => void;
  sendLabel: string;
  sendingMessage: ChatUiMessage;
  speakingMessageId: string | null;
  ttsAutoEnabled: boolean;
  voiceAutoLabel: string;
  voicePlayLabel: string;
  voiceStopLabel: string;
};

export function ChatPanel({
  chatError,
  chatInput,
  chatMessages,
  chatStageRef,
  historyHintText,
  inputPlaceholder,
  isSending,
  onChangeChatInput,
  onSubmitChat,
  onToggleTtsAuto,
  onVoiceAction,
  sendLabel,
  sendingMessage,
  speakingMessageId,
  ttsAutoEnabled,
  voiceAutoLabel,
  voicePlayLabel,
  voiceStopLabel
}: ChatPanelProps) {
  return (
    <section className="chat-zone flex min-h-0 flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
      <div className="gptdj-chat-panel flex min-h-0 flex-1 flex-col">
        {chatMessages.length > 2 ? (
          <div className="gptdj-chat-history-hint">
            <span className="gptdj-chat-history-line" />
            <span>{historyHintText}</span>
            <button
              className={`gptdj-chat-voice-toggle ${ttsAutoEnabled ? "gptdj-chat-voice-toggle-active" : ""}`}
              onClick={onToggleTtsAuto}
              type="button"
            >
              {voiceAutoLabel}
            </button>
            <span className="gptdj-chat-history-line" />
          </div>
        ) : null}

        <div className="gptdj-chat-stage" ref={chatStageRef}>
          <div className="gptdj-chat-stage-inner">
            {chatMessages.map((item) => (
              <article key={item.id} className={`gptdj-chat-row ${item.role === "user" ? "gptdj-chat-row-user" : ""}`}>
                <div className={`gptdj-chat-avatar ${item.role === "user" ? "gptdj-chat-avatar-user" : ""}`}>{item.avatar}</div>
                <div className="gptdj-chat-bubble-wrap">
                  <div className={`gptdj-chat-meta ${item.role === "user" ? "gptdj-chat-meta-user" : ""}`}>
                    <span className="gptdj-chat-name">{item.meta}</span>
                    <span className="gptdj-chat-time">{item.time}</span>
                    {item.role === "assistant" ? (
                      <button
                        aria-label={speakingMessageId === item.id ? voiceStopLabel : voicePlayLabel}
                        className={`gptdj-chat-voice-btn ${speakingMessageId === item.id ? "gptdj-chat-voice-btn-active" : ""}`}
                        onClick={() => onVoiceAction(item)}
                        type="button"
                      >
                        {speakingMessageId === item.id ? voiceStopLabel : voicePlayLabel}
                      </button>
                    ) : null}
                  </div>
                  <div
                    className={`gptdj-chat-bubble ${
                      item.role === "assistant" ? "gptdj-chat-bubble-assistant" : "gptdj-chat-bubble-user"
                    }`}
                  >
                    {item.body}
                  </div>
                </div>
              </article>
            ))}

            {isSending ? (
              <article className="gptdj-chat-row">
                <div className="gptdj-chat-avatar">{sendingMessage.avatar}</div>
                <div className="gptdj-chat-bubble-wrap">
                  <div className="gptdj-chat-meta">
                    <span className="gptdj-chat-name">{sendingMessage.meta}</span>
                    <span className="gptdj-chat-time">{sendingMessage.time}</span>
                  </div>
                  <div className="gptdj-chat-bubble gptdj-chat-bubble-assistant">{sendingMessage.body}</div>
                </div>
              </article>
            ) : null}

            {chatError ? (
              <article className="chat-error-card">
                <p className="text-sm leading-7 text-[#ffd7d3]">{chatError}</p>
              </article>
            ) : null}
          </div>
        </div>

        <form className="gptdj-chat-composer" onSubmit={onSubmitChat}>
          <div className="gptdj-chat-input-shell">
            <textarea
              className="radio-input gptdj-chat-input"
              onChange={onChangeChatInput}
              placeholder={inputPlaceholder}
              rows={1}
              value={chatInput}
            />
          </div>
          <button aria-label={sendLabel} className="gptdj-send-btn" disabled={isSending} type="submit">
            <span className="gptdj-send-icon" aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
