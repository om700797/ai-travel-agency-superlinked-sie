"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { MercuryChat } from "@/components/MercuryChat";
import { ZarvisPanel } from "@/components/ZarvisPanel";
import { MERCURY_ASK_EVENT } from "@/lib/aiAsk";

/** Header entry points for both assistants. Panels live in #ai-root. */
export function AssistantLauncher() {
  const [mercuryOpen, setMercuryOpen] = useState(false);
  const [zarvisOpen, setZarvisOpen] = useState(false);
  const [seed, setSeed] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    const onAsk = (event: Event) => {
      const prompt = (event as CustomEvent<string>).detail;
      if (!prompt) return;
      setSeed({ id: Date.now(), text: prompt });
      setMercuryOpen(true);
    };
    window.addEventListener(MERCURY_ASK_EVENT, onAsk);
    return () => window.removeEventListener(MERCURY_ASK_EVENT, onAsk);
  }, []);

  return (
    <>
      <button
        type="button"
        className="ai-btn"
        onClick={() => setMercuryOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={mercuryOpen}
        aria-label="Mercury travel chat"
      >
        <Icon name="spark" size={16} />
        <span className="ai-btn__label" aria-hidden>
          Chat
        </span>
      </button>
      <button
        type="button"
        className="ai-btn ai-btn--zarvis"
        onClick={() => setZarvisOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={zarvisOpen}
        aria-label="Open Zarvis voice assistant"
      >
        <span className="ai-btn__orb" aria-hidden />
        <span className="ai-btn__label" aria-hidden>
          Zarvis
        </span>
      </button>

      <MercuryChat open={mercuryOpen} onClose={() => setMercuryOpen(false)} seed={seed} />
      <ZarvisPanel open={zarvisOpen} onClose={() => setZarvisOpen(false)} />
    </>
  );
}
