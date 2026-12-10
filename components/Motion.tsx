"use client";

import { useEffect } from "react";

// Small motion layer for the page:
// - `.tilt` cards lean toward the pointer, like a pane of glass in your hand.
// - `.count` numbers (the stats) count up the first time they scroll into view.
// Everything is skipped when the visitor asks for reduced motion.
export default function Motion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cleanups: (() => void)[] = [];

    // ── Tilt ──
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let frame = 0;
      let last: PointerEvent | null = null;
      let current: HTMLElement | null = null;

      const reset = (el: HTMLElement) => el.style.setProperty("--ra", "0deg");

      const update = () => {
        frame = 0;
        if (!last) return;
        const el = (last.target as Element | null)?.closest?.(".tilt") as HTMLElement | null;
        if (current && current !== el) reset(current);
        current = el;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = (last.clientX - r.left) / r.width - 0.5; // -0.5 … 0.5
        const dy = (last.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ax", (-dy).toFixed(3));
        el.style.setProperty("--ay", dx.toFixed(3));
        el.style.setProperty("--ra", `${(Math.hypot(dx, dy) * 9).toFixed(2)}deg`);
      };
      const onMove = (e: PointerEvent) => {
        last = e;
        if (!frame) frame = requestAnimationFrame(update);
      };
      const onLeave = () => {
        if (current) reset(current);
        current = null;
      };
      document.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        document.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        if (frame) cancelAnimationFrame(frame);
      });
    }

    // ── Count up ──
    const counters = Array.from(document.querySelectorAll<HTMLElement>(".count"));
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          const el = e.target as HTMLElement;
          const text = el.dataset.final ?? el.textContent ?? "";
          const m = text.match(/^(\D*)(\d+)(.*)$/);
          if (!m) return;
          const [, pre, num, post] = m;
          const target = Number(num);
          const start = performance.now();
          const dur = 1100 + target * 25;
          const tick = (now: number) => {
            const t = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = `${pre}${Math.round(target * eased)}${post}`;
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
      { threshold: 0.6 },
    );
    counters.forEach((el) => {
      el.dataset.final = el.textContent ?? "";
      io.observe(el);
    });
    cleanups.push(() => io.disconnect());

    return () => cleanups.forEach((f) => f());
  }, []);

  return null;
}
