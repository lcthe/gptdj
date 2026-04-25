"use client";

import type { ChangeEventHandler, FormEventHandler, KeyboardEventHandler, RefObject } from "react";
import { splitMessageIntoParagraphs } from "../lib/chat";
import type { ChatSuggestionTrack, ChatUiMessage } from "../types/chat";

type ChatPanelProps = {
  areAllSuggestionsAdded: (message: ChatUiMessage) => boolean;
  chatError: string;
  chatInput: string;
  chatMessages: ChatUiMessage[];
  chatStageRef: RefObject<HTMLDivElement>;
  historyHintText: string;
  inputPlaceholder: string;
  isSending: boolean;
  isSuggestionAdded: (messageId: string, trackId: string) => boolean;
  loadingVoiceMessageId: string | null;
  onAddAllSuggestions: (message: ChatUiMessage) => void;
  onAddSuggestion: (messageId: string, track: ChatSuggestionTrack) => void;
  onChangeChatInput: ChangeEventHandler<HTMLTextAreaElement>;
  onChatInputKeyDown: KeyboardEventHandler<HTMLTextAreaElement>;
  onSubmitChat: FormEventHandler<HTMLFormElement>;
  onToggleTtsAuto: () => void;
  onVoiceAction: (message: ChatUiMessage) => void;
  sendLabel: string;
  suggestionActionLabel: string;
  suggestionAddAllLabel: string;
  suggestionAddedAllLabel: string;
  suggestionAddedLabel: string;
  sendingMessage: ChatUiMessage;
  speakingMessageId: string | null;
  ttsAutoEnabled: boolean;
  voiceAutoLabel: string;
  voicePlayLabel: string;
  voiceStopLabel: string;
};

export function ChatPanel({
  areAllSuggestionsAdded,
  chatError,
  chatInput,
  chatMessages,
  chatStageRef,
  historyHintText,
  inputPlaceholder,
  isSending,
  isSuggestionAdded,
  loadingVoiceMessageId,
  onAddAllSuggestions,
  onAddSuggestion,
  onChangeChatInput,
  onChatInputKeyDown,
  onSubmitChat,
  onToggleTtsAuto,
  onVoiceAction,
  sendLabel,
  suggestionActionLabel,
  suggestionAddAllLabel,
  suggestionAddedAllLabel,
  suggestionAddedLabel,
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
                <div className={`gptdj-chat-avatar ${item.role === "user" ? "gptdj-chat-avatar-user" : ""}`}>
                  {item.avatarImageUrl ? <img src={item.avatarImageUrl} alt={item.meta} /> : item.avatar}
                </div>
                <div className="gptdj-chat-bubble-wrap">
                  <div className={`gptdj-chat-meta ${item.role === "user" ? "gptdj-chat-meta-user" : ""}`}>
                    <span className="gptdj-chat-name">{item.meta}</span>
                    <span className="gptdj-chat-time">{item.time}</span>
                    {item.role === "assistant" ? (
                      <button
                        aria-label={
                          loadingVoiceMessageId === item.id
                            ? voicePlayLabel
                            : speakingMessageId === item.id
                              ? voiceStopLabel
                              : voicePlayLabel
                        }
                        className={`gptdj-chat-voice-btn ${
                          speakingMessageId === item.id || loadingVoiceMessageId === item.id ? "gptdj-chat-voice-btn-active" : ""
                        } ${loadingVoiceMessageId === item.id ? "gptdj-chat-voice-btn-loading" : ""}`}
                        onClick={() => onVoiceAction(item)}
                        type="button"
                      >
                        {loadingVoiceMessageId === item.id ? <span className="gptdj-chat-voice-spinner" aria-hidden="true" /> : null}
                        {loadingVoiceMessageId === item.id ? "" : speakingMessageId === item.id ? voiceStopLabel : voicePlayLabel}
                      </button>
                    ) : null}
                  </div>
                  <div
                    className={`gptdj-chat-bubble ${
                      item.role === "assistant" ? "gptdj-chat-bubble-assistant" : "gptdj-chat-bubble-user"
                    }`}
                  >
                    {splitMessageIntoParagraphs(item.body).map((paragraph, index) => (
                      <p key={`${item.id}-${index}`}>{paragraph}</p>
                    ))}
                  </div>
                  {item.role === "assistant" && item.suggestions?.length ? (
                    <div className="gptdj-chat-suggestions">
                      <div className="gptdj-chat-suggestions-toolbar">
                        <span className="gptdj-chat-suggestions-count">{item.suggestions.length}</span>
                        <button
                          className={`gptdj-chat-suggestion-bulk ${
                            areAllSuggestionsAdded(item) ? "gptdj-chat-suggestion-bulk-added" : ""
                          }`}
                          disabled={areAllSuggestionsAdded(item)}
                          onClick={() => onAddAllSuggestions(item)}
                          type="button"
                        >
                          {areAllSuggestionsAdded(item) ? suggestionAddedAllLabel : suggestionAddAllLabel}
                        </button>
                      </div>
                      {item.suggestions.map((track, index) => {
                        const added = isSuggestionAdded(item.id, track.sourceTrackId);
                        const isPrimary = index === 0;

                        return (
                          <button
                            key={`${item.id}-${track.sourceTrackId}`}
                            className={`gptdj-chat-suggestion ${
                              isPrimary ? "gptdj-chat-suggestion-primary" : "gptdj-chat-suggestion-secondary"
                            } ${added ? "gptdj-chat-suggestion-added" : ""}`}
                            disabled={added}
                            onClick={() => onAddSuggestion(item.id, track)}
                            type="button"
                          >
                            <span className="gptdj-chat-suggestion-leading" aria-hidden="true">
                              {isPrimary ? "★" : "▶"}
                            </span>
                            <span className="gptdj-chat-suggestion-copy">
                              <span className="gptdj-chat-suggestion-title">{track.title}</span>
                              <span className="gptdj-chat-suggestion-meta">
                                {[track.artist, track.album].filter(Boolean).join(" · ")}
                              </span>
                              {track.note ? <span className="gptdj-chat-suggestion-note">{track.note}</span> : null}
                            </span>
                            <span className="gptdj-chat-suggestion-action">
                              {added ? suggestionAddedLabel : suggestionActionLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </article>
            ))}

            {isSending ? (
              <article className="gptdj-chat-row">
                <div className="gptdj-chat-avatar">
                  {sendingMessage.avatarImageUrl ? <img src={sendingMessage.avatarImageUrl} alt={sendingMessage.meta} /> : sendingMessage.avatar}
                </div>
                <div className="gptdj-chat-bubble-wrap">
                  <div className="gptdj-chat-meta">
                    <span className="gptdj-chat-name">{sendingMessage.meta}</span>
                    <span className="gptdj-chat-time">{sendingMessage.time}</span>
                  </div>
                  <div className="gptdj-chat-bubble gptdj-chat-bubble-assistant">
                    {splitMessageIntoParagraphs(sendingMessage.body).map((paragraph, index) => (
                      <p key={`${sendingMessage.id}-${index}`}>{paragraph}</p>
                    ))}
                  </div>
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
              onKeyDown={onChatInputKeyDown}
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
