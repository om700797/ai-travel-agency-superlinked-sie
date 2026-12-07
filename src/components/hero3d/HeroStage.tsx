"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import HeroScene from "./HeroScene";
import { HERO_CSS } from "./palette";
import { useLocaleContext } from "@/i18n/LocaleProvider";

type Capability = "checking" | "live" | "static";

function systemAllows3D(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return false;
  if (nav.connection?.effectiveType && /(^|-)2g$/.test(nav.connection.effectiveType)) return false;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory < 2) return false;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) return false;
  try {
    const probe = document.createElement("canvas");
    const ctx = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!ctx) return false;
    // A software renderer (SwiftShader, llvmpipe) draws every frame on the CPU
    // and starves the main thread, so the static poster is the better hero there.
    const info = ctx.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? "") : "";
    if (/swiftshader|llvmpipe|software(rasterizer)?|basic render/i.test(renderer)) return false;
    return true;
  } catch {
    return false;
  }
}

export default function HeroStage() {
  const { t } = useLocaleContext();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [capability, setCapability] = useState<Capability>("checking");
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  /* Load the 3D chunk only when the stage is close to the viewport. */
  useEffect(() => {
    if (!systemAllows3D()) {
      setCapability("static");
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    let mounted = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !mounted) {
          mounted = true;
          setCapability("live");
          io.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );
    io.observe(stage);
    return () => io.disconnect();
  }, []);

  /* Scroll parallax on the layered cards (transform only, reduced-motion safe). */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const depth = [-16, 26];
      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
        card.style.transform = `translate3d(0, ${(offset * depth[index]).toFixed(2)}px, 0)`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="cx-stage" ref={stageRef} data-mode={capability} data-ready={ready ? "true" : "false"}>
      <div className="cx-stage__art" aria-hidden="true">
        <svg viewBox="0 0 600 460" role="presentation" focusable="false">
          <defs>
            <radialGradient id="cx-globe-fill" cx="38%" cy="30%" r="72%">
              <stop offset="0%" stopColor={HERO_CSS.globeCore} />
              <stop offset="62%" stopColor={HERO_CSS.globeMid} />
              <stop offset="100%" stopColor={HERO_CSS.globeEdge} />
            </radialGradient>
            <linearGradient id="cx-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={HERO_CSS.ringLight} />
              <stop offset="100%" stopColor={HERO_CSS.ringDark} />
            </linearGradient>
            <radialGradient id="cx-shadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={HERO_CSS.shadow} />
              <stop offset="100%" stopColor="rgba(18,19,24,0)" />
            </radialGradient>
          </defs>
          <ellipse cx="300" cy="372" rx="188" ry="46" fill="url(#cx-shadow)" />
          <g fill="none" stroke="url(#cx-ring)" strokeWidth="1.1" opacity="0.85">
            <ellipse cx="300" cy="238" rx="212" ry="74" transform="rotate(-13 300 238)" />
            <ellipse cx="300" cy="238" rx="246" ry="96" transform="rotate(-13 300 238)" opacity="0.45" />
          </g>
          <circle cx="300" cy="232" r="132" fill="url(#cx-globe-fill)" stroke={HERO_CSS.globeEdge} />
          <g fill="none" stroke={HERO_CSS.graticule} strokeWidth="0.9" opacity="0.6">
            <ellipse cx="300" cy="232" rx="132" ry="42" />
            <ellipse cx="300" cy="232" rx="132" ry="86" />
            <ellipse cx="300" cy="232" rx="132" ry="122" opacity="0.5" />
            <ellipse cx="300" cy="232" rx="42" ry="132" />
            <ellipse cx="300" cy="232" rx="86" ry="132" />
            <ellipse cx="300" cy="232" rx="122" ry="132" opacity="0.5" />
            <line x1="168" y1="232" x2="432" y2="232" />
          </g>
          <g fill="none" stroke={HERO_CSS.arc} strokeWidth="1.6" strokeLinecap="round">
            <path d="M214 296 Q 300 154 396 276" opacity="0.8" />
          </g>
          <circle cx="214" cy="296" r="4.5" fill={HERO_CSS.node} />
          <circle cx="396" cy="276" r="4.5" fill={HERO_CSS.node} />
          <g transform="translate(432 128) rotate(18)">
            <path d="M0 0 L 40 -9 L 44 -4 L 10 6 Z" fill={HERO_CSS.ringLight} />
            <path d="M0 0 L 40 9 L 44 4 L 10 -6 Z" fill={HERO_CSS.ringDark} opacity="0.9" />
            <rect x="-16" y="-4.5" width="24" height="9" rx="4.5" fill={HERO_CSS.planeBody} stroke={HERO_CSS.graticule} />
          </g>
          <g transform="translate(166 372) rotate(-6)">
            <rect x="0" y="0" width="112" height="46" rx="12" fill={HERO_CSS.bus} />
            <rect x="8" y="8" width="78" height="16" rx="6" fill="#cfe0ee" opacity="0.85" />
            <rect x="90" y="8" width="14" height="16" rx="5" fill={HERO_CSS.stripe} />
            <rect x="0" y="30" width="112" height="5" fill={HERO_CSS.stripe} />
            <circle cx="26" cy="48" r="8" fill="#14161b" />
            <circle cx="88" cy="48" r="8" fill="#14161b" />
          </g>
        </svg>
      </div>

      {capability === "live" ? <HeroScene onReady={onReady} /> : null}

      <div className="cx-stage__cards">
        <div
          className="cx-float cx-float--a"
          ref={(node) => {
            cardRefs.current[0] = node;
          }}
        >
          <span className="cx-float__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" />
            </svg>
          </span>
          <div className="cx-float__text">
            <strong>{t("hero.card1Title")}</strong>
            <p>{t("hero.card1Body")}</p>
          </div>
        </div>
        <div
          className="cx-float cx-float--b"
          ref={(node) => {
            cardRefs.current[1] = node;
          }}
        >
          <span className="cx-float__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6l7-3Z" />
              <path d="M9 12l2.2 2.2L15.5 10" />
            </svg>
          </span>
          <div className="cx-float__text">
            <strong>{t("hero.card2Title")}</strong>
            <p>{t("hero.card2Body")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
