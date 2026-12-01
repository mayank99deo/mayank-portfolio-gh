"use client";
// The moving ticker: the five lines, set on a path around the band's border (SMIL startOffset, no JS per frame).
// Paused on hover, on focus inside the band, while off screen and by the Pause button. Not drawn under reduced motion.
import { useEffect, useRef, useState } from "react";
import {
  copiesNeeded,
  durationS,
  offsets,
  perimeterPath,
} from "@/lib/ticker-path";

const SVG = "http://www.w3.org/2000/svg";
const INSET = 14;
const SEP = "  •  ";

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

/** One run of text: org names bold, bullets in pencil. */
function fillRun(t: SVGTextElement | SVGTextPathElement, lines: string[]) {
  lines.forEach((line) => {
    const i = line.indexOf(" › ");
    const org = i > 0 ? line.slice(0, i) : "";
    const b = el("tspan", { class: "tk-org" });
    b.textContent = org;
    t.append(b, document.createTextNode(line.slice(org.length)));
    const dot = el("tspan", { class: "tk-dot" });
    dot.textContent = SEP;
    t.append(dot);
  });
}

export function TickerMotion({ lines }: { lines: string[] }) {
  const host = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [on, setOn] = useState(false);
  const pausedRef = useRef(false);
  const apply = useRef<() => void>(() => {});

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const box = host.current;
    const band = box?.closest<HTMLElement>(".signoff");
    if (!box || !band) return;
    let svg: SVGSVGElement | null = null;
    let live = true;
    let hover = false;
    let focus = false;
    let visible = true;

    const sync = () => {
      setOn(!mq.matches);
      if (!svg) return;
      const stop = pausedRef.current || hover || focus || !visible;
      if (stop) svg.pauseAnimations();
      else svg.unpauseAnimations();
    };
    apply.current = sync;

    const build = () => {
      svg?.remove();
      svg = null;
      if (mq.matches || !live) return;
      const w = band.clientWidth;
      const h = band.clientHeight;
      const { d, length } = perimeterPath(w, h, INSET);
      const s = el("svg", {
        class: "tk-svg",
        viewBox: `0 0 ${w} ${h}`,
        width: String(w),
        height: String(h),
        "aria-hidden": "true",
        focusable: "false",
      });
      const path = el("path", { id: "tk-path", d, fill: "none" });
      s.append(path);
      // measure one run
      const probe = el("text", { class: "tk-text" });
      fillRun(probe, lines);
      s.append(probe);
      box.prepend(s);
      const run = probe.getComputedTextLength();
      probe.remove();
      if (!(run > 0)) {
        s.remove();
        return;
      }
      const n = copiesNeeded(length, run);
      for (const o of offsets(run, n)) {
        const t = el("text", { class: "tk-text" });
        const tp = el("textPath", { href: "#tk-path", startOffset: `${o.from}` });
        fillRun(tp, lines);
        tp.append(
          el("animate", {
            attributeName: "startOffset",
            from: `${o.from}`,
            to: `${o.to}`,
            dur: `${durationS(run)}s`,
            repeatCount: "indefinite",
          }),
        );
        t.append(tp);
        s.append(t);
      }
      svg = s;
      sync();
    };

    const start = () => {
      build();
      sync();
    };
    document.fonts.ready.then(() => live && start());

    const ro = new ResizeObserver(() => live && build());
    ro.observe(band);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(band);
    const enter = () => ((hover = true), sync());
    const leave = () => ((hover = false), sync());
    const fin = () => ((focus = true), sync());
    const fout = (e: FocusEvent) => {
      if (!band.contains(e.relatedTarget as Node | null)) {
        focus = false;
        sync();
      }
    };
    band.addEventListener("pointerenter", enter);
    band.addEventListener("pointerleave", leave);
    band.addEventListener("focusin", fin);
    band.addEventListener("focusout", fout);
    const onMq = () => (build(), sync());
    mq.addEventListener("change", onMq);
    sync();
    return () => {
      live = false;
      ro.disconnect();
      io.disconnect();
      band.removeEventListener("pointerenter", enter);
      band.removeEventListener("pointerleave", leave);
      band.removeEventListener("focusin", fin);
      band.removeEventListener("focusout", fout);
      mq.removeEventListener("change", onMq);
      svg?.remove();
    };
  }, [lines]);

  useEffect(() => {
    pausedRef.current = paused;
    apply.current();
  }, [paused]);

  const label = paused ? "Play the ticker" : "Pause the ticker";
  return (
    <div className="tk" ref={host}>
      {on && (
        <button
          type="button"
          className="tk-pause"
          data-js-ticker-pause
          onClick={() => setPaused((p) => !p)}
        >
          {label}
        </button>
      )}
    </div>
  );
}
