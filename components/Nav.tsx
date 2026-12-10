"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { profile, sections } from "@/lib/data";
import ThemeToggle from "./ThemeToggle";
import { openPalette } from "./CommandPalette";

const LINKS = sections.slice(0, 6);

export default function Nav() {
  const [active, setActive] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  // While a nav click scrolls the page, the section it is heading to. The lens
  // stays there instead of hopping through every section on the way.
  const lock = useRef<string | null>(null);
  const unlockTimer = useRef<number>(0);
  // Unlock once the page has been still for a moment. (`scrollend` can fire
  // right as a smooth scroll starts, so it can't be trusted for this.)
  const armUnlock = useCallback((ms: number) => {
    window.clearTimeout(unlockTimer.current);
    unlockTimer.current = window.setTimeout(() => (lock.current = null), ms);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      if (lock.current !== null) armUnlock(450);
      setScrolled(window.scrollY > 8);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? window.scrollY / max : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          if (lock.current !== null) {
            if (e.target.id !== lock.current) return; // still on the way
            lock.current = null; // arrived
          }
          setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
      window.clearTimeout(unlockTimer.current);
    };
  }, [armUnlock]);

  // Clicking a link moves the lens straight there, then lets scrolling take over again.
  const go = useCallback((id: string) => {
    setActive(id);
    lock.current = id;
    armUnlock(700); // in case the page doesn't need to scroll at all
  }, [armUnlock]);

  const lensRef = useLiquidLens(active);

  return (
    <header className={`nav ${scrolled ? "scrolled" : ""}`}>
      <div className="nav-inner">
        <a href="#top" className="brand" aria-label={`${profile.name}, back to top`} onClick={() => go("")}>
          <span className="brand-mark brand-avatar" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/avatar.webp" alt="" width={32} height={32} decoding="async" />
          </span>
          <span className="brand-name">{profile.name}</span>
        </a>
        <nav aria-label="Sections" className="nav-links">
          <span ref={lensRef} className="nav-lens" aria-hidden />
          {LINKS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              data-id={s.id}
              className={active === s.id ? "on" : ""}
              aria-current={active === s.id ? "location" : undefined}
              onClick={() => go(s.id)}
            >
              {s.label}
            </a>
          ))}
        </nav>
        <div className="nav-actions">
          <button className="kbd-btn mono" onClick={openPalette} aria-label="Open command menu">
            <span className="kbd-label">Search</span> <kbd>Ctrl K</kbd>
          </button>
          <ThemeToggle />
          <a href="#contact" className="btn btn-sm btn-primary" onClick={() => go("contact")}>
            Hire me
          </a>
        </div>
        <div className="nav-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden />
      </div>
    </header>
  );
}

const LEAD = { k: 430, c: 25 }; // stiff, a little bouncy
const TRAIL = { k: 190, c: 21 }; // softer, catches up

/**
 * The glass "lens" behind the active nav link.
 *
 * Its left and right edges are two separate springs. The edge in the direction
 * of travel is stiffer, so it leads and the other trails behind: the lens
 * stretches like a drop of liquid, squashes a little with speed, overshoots,
 * and settles. Under reduced motion it simply jumps.
 */
function useLiquidLens(active: string) {
  const ref = useRef<HTMLSpanElement>(null);
  const state = useRef({ l: 0, r: 0, vl: 0, vr: 0, tl: 0, tr: 0, right: true, shown: false, raf: 0, last: 0 });

  const draw = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const s = state.current;
    const width = Math.max(0, s.r - s.l);
    const speed = Math.abs((s.vl + s.vr) / 2);
    const squash = Math.min(0.22, speed / 5000); // flatter while it's moving fast
    el.style.transform = `translateX(${s.l}px) scaleY(${1 - squash})`;
    el.style.width = `${width}px`;
    el.style.setProperty("--lens-glow", Math.min(1, speed / 1500).toFixed(3));
  }, []);

  const measure = useCallback((id: string) => {
    const lens = ref.current;
    const link = lens?.parentElement?.querySelector<HTMLElement>(`a[data-id="${id}"]`);
    return link ? { l: link.offsetLeft, r: link.offsetLeft + link.offsetWidth } : null;
  }, []);

  useLayoutEffect(() => {
    const el = ref.current;
    const s = state.current;
    if (!el) return;
    const target = active ? measure(active) : null;

    if (!target) {
      el.classList.remove("on");
      s.shown = false;
      return;
    }

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!s.shown || reduce) {
      // First appearance (or reduced motion): place it, then fade it in.
      Object.assign(s, { l: target.l, r: target.r, vl: 0, vr: 0, tl: target.l, tr: target.r });
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      draw();
      el.classList.add("on");
      s.shown = true;
      return;
    }

    s.tl = target.l;
    s.tr = target.r;
    s.right = target.l > s.l; // read by a spring loop that may already be running

    const step = (now: number) => {
      // Integrate the real time since the last frame in small, fixed steps, so the
      // lens moves at the same speed on a slow device as on a 120 Hz screen.
      let elapsed = Math.min(0.1, (now - (s.last || now - 16)) / 1000);
      s.last = now;
      const L = s.right ? TRAIL : LEAD;
      const R = s.right ? LEAD : TRAIL;
      while (elapsed > 0) {
        const dt = Math.min(1 / 240, elapsed);
        elapsed -= dt;
        s.vl += (-L.k * (s.l - s.tl) - L.c * s.vl) * dt;
        s.vr += (-R.k * (s.r - s.tr) - R.c * s.vr) * dt;
        s.l += s.vl * dt;
        s.r += s.vr * dt;
        if (s.r - s.l < 24) s.r = s.l + 24; // never pinch to nothing
      }
      draw();
      const settled =
        Math.abs(s.l - s.tl) < 0.3 && Math.abs(s.r - s.tr) < 0.3 && Math.abs(s.vl) < 4 && Math.abs(s.vr) < 4;
      if (settled) {
        Object.assign(s, { l: s.tl, r: s.tr, vl: 0, vr: 0, raf: 0, last: 0 });
        draw();
      } else {
        s.raf = requestAnimationFrame(step);
      }
    };
    if (!s.raf) {
      s.last = 0;
      s.raf = requestAnimationFrame(step);
    }
  }, [active, draw, measure]);

  // Keep it on the right link when fonts load or the window resizes.
  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const ro = new ResizeObserver(() => {
      const s = state.current;
      const link = parent.querySelector<HTMLElement>("a.on");
      if (!link || s.raf) return;
      Object.assign(s, { l: link.offsetLeft, r: link.offsetLeft + link.offsetWidth, tl: link.offsetLeft, tr: link.offsetLeft + link.offsetWidth });
      draw();
    });
    ro.observe(parent);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(state.current.raf);
    };
  }, [draw]);

  return ref;
}
