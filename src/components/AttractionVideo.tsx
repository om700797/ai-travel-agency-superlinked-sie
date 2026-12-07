"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Icon } from "@/components/Icon";
import { embedSrc, type AttractionVideo } from "@/data/attractionVideos";

/**
 * The viewer pressed play and we mounted the frame. `mounted` only means the
 * iframe document loaded — YouTube serves an error page inside a frame too, so
 * it is not proof of playback. `ready` and `playing` are only set when the
 * player itself answers over postMessage.
 */
type PlayerState = "idle" | "mounting" | "mounted" | "ready" | "playing" | "silent";

const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";
const CHANNEL_ID = "attraction-video";
const HANDSHAKE_MS = 8000;

/**
 * Click-to-play poster. Nothing loads from YouTube until the viewer asks for it,
 * so the page stays light and no third-party request fires on a mere visit.
 */
export function AttractionVideoCard({ video, poster }: { video: AttractionVideo; poster?: string }) {
  const [state, setState] = useState<PlayerState>("idle");
  const [origin, setOrigin] = useState("");
  const [frameKey, setFrameKey] = useState(0);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (state === "playing" || state === "ready") return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== PLAYER_ORIGIN) return;
      let data: unknown;
      try {
        data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (!data || typeof data !== "object") return;
      const msg = data as { event?: string; id?: string; info?: { playerState?: number } };
      if (msg.id !== undefined && String(msg.id) !== CHANNEL_ID) return;
      if (msg.event === "onReady") {
        setState((prev) => (prev === "playing" ? prev : "ready"));
        return;
      }
      if (msg.event === "infoDelivery" && typeof msg.info?.playerState === "number") {
        // 1 = playing, 3 = buffering. Anything else is cued, paused or unstarted.
        if (msg.info.playerState === 1) setState("playing");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [state]);

  useEffect(() => {
    if (state !== "mounted" && state !== "mounting") return;
    // The parent has to keep announcing itself; the player only answers a
    // listener, so a silent frame stays `mounted` and never claims playback.
    const ping = window.setInterval(() => {
      frameRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "listening", id: CHANNEL_ID, channel: "widget" }),
        PLAYER_ORIGIN,
      );
    }, 250);
    const timer = window.setTimeout(
      () => {
        window.clearInterval(ping);
        setState((prev) => (prev === "mounted" || prev === "mounting" ? "silent" : prev));
      },
      state === "mounting" ? HANDSHAKE_MS + 4000 : HANDSHAKE_MS,
    );
    return () => {
      window.clearInterval(ping);
      window.clearTimeout(timer);
    };
  }, [state]);

  const start = () => {
    setOrigin(window.location.origin);
    setFrameKey((key) => key + 1);
    setState("mounting");
  };

  const showFrame = state !== "idle";

  return (
    <figure className={`attraction-video${poster ? " has-poster" : ""}`} data-video-id={video.videoId} data-player-state={state}>
      <div className="attraction-video__frame">
        {showFrame ? (
          <iframe
            key={frameKey}
            ref={frameRef}
            className="attraction-video__iframe"
            src={embedSrc(video.videoId, origin || undefined)}
            title={`${video.title} — ${video.publisher}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            onLoad={() => setState((prev) => (prev === "mounting" ? "mounted" : prev))}
          />
        ) : (
          <button
            type="button"
            className="attraction-video__play"
            onClick={start}
            aria-label={`Play the ${video.publisher} video of ${video.title}`}
          >
            {poster ? (
              <Image className="attraction-video__poster" src={poster} alt="" fill sizes="(max-width: 700px) 100vw, 560px" />
            ) : null}
            <span className="attraction-video__badge" aria-hidden="true">
              <Icon name="play" />
            </span>
            <span className="attraction-video__caption">
              Watch {video.title}
              <span className="attraction-video__source">{video.publisher}</span>
            </span>
          </button>
        )}
      </div>
      <p className="attraction-video__status" role="status" data-player-status={state}>
        {state === "mounting" || state === "mounted" ? "Loading the YouTube player…" : null}
        {state === "ready" ? "YouTube player ready — press play in the frame." : null}
        {state === "playing" ? "Playing from YouTube." : null}
        {state === "silent" ? (
          <>
            The frame loaded but the YouTube player did not answer here, so playback is not confirmed.{" "}
            <a className="attraction-video__fallback" href={video.watch} target="_blank" rel="noopener noreferrer">
              Watch it on YouTube
            </a>{" "}
            instead.
          </>
        ) : null}
      </p>
      <figcaption className="attraction-video__note">
        {video.note}{" "}
        <a className="attraction-video__link" href={video.watch} target="_blank" rel="noopener noreferrer">
          Open on YouTube
        </a>
      </figcaption>
    </figure>
  );
}
