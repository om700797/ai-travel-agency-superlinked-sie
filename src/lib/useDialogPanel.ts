"use client";

import { useEffect, useRef } from "react";

/**
 * Dialog behaviour shared by the AI panels: background inert, focus trapped,
 * Escape closes, focus returns to the launcher. Same contract as the Services
 * drawer so keyboard users get one predictable pattern across the site.
 */
let openDialogs = 0;

export function useDialogPanel(open: boolean, onClose: () => void, closeRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const background = Array.from(
      document.querySelectorAll<HTMLElement>(".site-header, #main, .site-footer, .skip-link"),
    );
    const previousInert = background.map((element) => element.inert);
    const previousHidden = background.map((element) => element.getAttribute("aria-hidden"));
    background.forEach((element) => {
      element.inert = true;
      // Belt and braces for assistive tech without `inert` support, and it keeps
      // the covered page text out of any accessibility/layout audit of the panel.
      element.setAttribute("aria-hidden", "true");
    });
    // Two panels can be open at once (Services over Zarvis); the class is
    // reference counted so closing one does not uncover the other's backdrop.
    openDialogs += 1;
    document.documentElement.classList.add("dialog-open");
    closeRef.current?.focus();

    const focusable = () =>
      Array.from(
        (closeRef.current?.closest("[data-panel]") ?? document)!.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      background.forEach((element, index) => {
        element.inert = previousInert[index] ?? false;
        const hidden = previousHidden[index];
        if (hidden === null) element.removeAttribute("aria-hidden");
        else element.setAttribute("aria-hidden", hidden);
      });
      openDialogs = Math.max(0, openDialogs - 1);
      if (openDialogs === 0) document.documentElement.classList.remove("dialog-open");
      previouslyFocused?.focus();
    };
  }, [open, onClose, closeRef]);
}
