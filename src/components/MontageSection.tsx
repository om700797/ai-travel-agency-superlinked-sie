"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

type Props = {
  label: string;
  title: string;
  body: string;
  playLabel: string;
  pauseLabel: string;
  caption: string;
  credit: string;
};

export function MontageSection({ label, title, body, playLabel, pauseLabel, caption, credit }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [armed, setArmed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setArmed(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setArmed(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!armed || !v) return;
    v.play().catch(() => setPlaying(false));
  }, [armed]);

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (!armed) {
      // First tap also attaches the source; the effect starts playback.
      setArmed(true);
      return;
    }
    if (v.paused) v.play().catch(() => setPlaying(false));
    else v.pause();
  };

  return (
    <section className="cx-montage" aria-label={label}>
      <div className="cx-montage__copy">
        <p className="eyebrow">{caption}</p>
        <h2>{title}</h2>
        <p>{body}</p>
      </div>
      <div className="cx-montage__frame" ref={frameRef}>
        <video
          ref={videoRef}
          className="cx-montage__video"
          src={armed ? "/destinations-montage.mp4" : undefined}
          poster="/destinations-flyover-poster.jpg"
          muted
          loop
          playsInline
          autoPlay
          preload="none"
          aria-label={title}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
        <button
          type="button"
          className="cx-montage__toggle"
          onClick={toggle}
          aria-pressed={playing}
          aria-label={playing ? pauseLabel : playLabel}
          disabled={failed}
        >
          <Icon name={playing ? "pause" : "play"} size={16} />
          <span>{playing ? pauseLabel : playLabel}</span>
        </button>
        <p className="cx-montage__credit">{credit}</p>
      </div>
    </section>
  );
}
