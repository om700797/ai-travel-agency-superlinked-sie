"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { askMercury } from "@/lib/aiAsk";

export type AiSuggestion = { label: string; prompt: string };

/**
 * Contextual "ask the assistant" chips. They open Mercury with the question
 * already written in the composer; the assistant's own panel says whether a
 * server key is present, so nothing here claims an answer exists.
 */
export function AiSuggestions({
  heading,
  note,
  suggestions,
}: {
  heading: string;
  note: string;
  suggestions: AiSuggestion[];
}) {
  const [sent, setSent] = useState<string | null>(null);

  return (
    <section className="ai-suggest" aria-label={heading}>
      <div className="ai-suggest__head">
        <span className="ai-suggest__mark" aria-hidden="true">
          <Icon name="spark" size={16} />
        </span>
        <div>
          <h2 className="ai-suggest__title">{heading}</h2>
          <p className="ai-suggest__note">{note}</p>
        </div>
      </div>
      <ul className="ai-suggest__list">
        {suggestions.map((suggestion) => (
          <li key={suggestion.label}>
            <button
              type="button"
              className="ai-suggest__chip"
              onClick={() => {
                askMercury(suggestion.prompt);
                setSent(suggestion.label);
              }}
            >
              <span>{suggestion.label}</span>
              <Icon name="arrow" size={14} />
            </button>
          </li>
        ))}
      </ul>
      <p className="ai-suggest__status" role="status" aria-live="polite">
        {sent ? `“${sent}” is waiting in the chat composer.` : ""}
      </p>
    </section>
  );
}
