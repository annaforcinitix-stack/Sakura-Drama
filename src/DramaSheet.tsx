import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import "./DramaSheet.css";

export function DramaSheet({ dramaId, children }: { dramaId: number; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const opener = document.activeElement;
    const scrollY = window.scrollY;
    document.body.classList.add("sk-drama-open");
    document.body.style.setProperty("--sk-drama-scroll", `-${scrollY}px`);
    return () => {
      document.body.classList.remove("sk-drama-open");
      document.body.style.removeProperty("--sk-drama-scroll");
      window.scrollTo(0, scrollY);
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    overlay.current?.scrollTo(0, 0);
    panel.current?.focus({ preventScroll: true });
  }, [dramaId]);

  return createPortal(
    <div className="sk-drama-overlay" ref={overlay}>
      <div className="sk-drama-panel" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="sk-drama-title">
        {children}
      </div>
    </div>,
    document.body,
  );
}
