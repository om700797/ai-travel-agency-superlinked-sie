"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { useLocaleContext } from "@/i18n/LocaleProvider";
import {
  attachClickSound,
  hydrateSoundPref,
  isSoundEnabled,
  playClick,
  setSoundEnabled,
  subscribeSound,
} from "@/lib/clickSound";

export function SoundToggle() {
  const { t } = useLocaleContext();
  const [enabled, setEnabledState] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrateSoundPref();
    setEnabledState(isSoundEnabled());
    setReady(true);
    const detach = attachClickSound();
    const unsubscribe = subscribeSound(setEnabledState);
    return () => {
      detach();
      unsubscribe();
    };
  }, []);

  const label = enabled ? t("sound.mute") : t("sound.unmute");

  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={ready ? enabled : false}
      aria-label={label}
      title={label}
      onClick={() => {
        const next = !enabled;
        setSoundEnabled(next);
        if (next) playClick(1);
      }}
    >
      <Icon name={enabled ? "sound" : "mute"} size={17} />
      <span className="sound-toggle__dot" aria-hidden="true" />
    </button>
  );
}
