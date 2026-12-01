"use client";
// The Journey ticket: a small rail ticket that gets a hole punched for each Home section the visitor actually reads,
// then turns over to "Next station". One IntersectionObserver watches the [data-js-stop] sections; a section that stays
// mostly on screen for 1.5 s is punched (timers pause while the tab is hidden). Punches live in sessionStorage.
// On phones (<= 768 px) CSS folds the card into a slim 24 px stub at the right edge; the tab opens it as a popover.
import { useEffect, useRef, useState } from "react";
import { EVENTS, STORE } from "@/lib/keys";
import { storeFor } from "@/lib/storage";
import {
  DWELL_MS,
  EMPTY,
  STOPS,
  due,
  isComplete,
  loadPunched,
  mostlyVisible,
  onVisibility,
  savePunched,
} from "@/lib/ticket";
import type { Stop, TicketState } from "@/lib/ticket";

// UI labels: what the live region calls each section.
const LABEL: Record<Stop, string> = {
  readme: "README",
  pinned: "Pinned",
  numbers: "Numbers",
  reels: "Reels",
  graph: "Career graph",
  upline: "The up line",
  composer: "Write to me",
};
const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);
const HOLE_X = (i: number) => 24 + 32 * i;
const HOLE_Y = 96;
const HOLE_R = 6;
const session = () => sessionStorage;

/** A mask that cuts one round hole per punch: every layer is opaque except its hole, and the layers intersect. */
function holes(punched: Stop[]): React.CSSProperties {
  const idx = STOPS.map((s, i) => (punched.includes(s) ? i : -1)).filter(
    (i) => i >= 0,
  );
  if (idx.length === 0) return {};
  const layers = idx.map(
    (i) =>
      `radial-gradient(circle ${HOLE_R}px at ${HOLE_X(i)}px ${HOLE_Y}px, transparent ${HOLE_R - 0.5}px, #000 ${HOLE_R}px)`,
  );
  return { maskImage: layers.join(","), maskComposite: "intersect" };
}

export function JourneyTicket({
  route,
  next,
  caption,
  total,
}: {
  route: string[];
  next: { title: string; disclaimer: string | null } | null;
  caption: string;
  total: number;
}) {
  const [punched, setPunched] = useState<Stop[]>([]);
  const [off, setOff] = useState(false);
  const [open, setOpen] = useState(false);
  const [say, setSay] = useState("");
  const [animate, setAnimate] = useState(false);
  const [atSignoff, setAtSignoff] = useState(false);
  const root = useRef<HTMLElement>(null);
  const tab = useRef<HTMLButtonElement>(null);
  const done = isComplete(punched);
  const nextTitle = next?.title ?? null;

  useEffect(() => {
    const { store, key } = storeFor("ticketOff");
    let state: TicketState = { ...EMPTY, punched: loadPunched(session) };
    // the server renders an empty ticket; what the visit already holds is read in after hydration
    queueMicrotask(() => {
      if (store.get(key)) setOff(true);
      setPunched(state.punched);
    });

    const timers = new Map<Stop, number>();
    const seen = new Map<Stop, boolean>();
    const run = (stop: Stop) => {
      timers.delete(stop);
      const r = due(state, Date.now());
      state = r.state;
      if (r.punched.length === 0) return;
      savePunched(session, state.punched);
      setAnimate(true);
      setPunched(state.punched);
      const n = state.punched.length;
      const names = r.punched.map((s) => LABEL[s]).join(", ");
      setSay(
        isComplete(state.punched)
          ? `Punched: ${names}. ${n} of ${STOPS.length}.${nextTitle ? ` Next station: ${nextTitle}.` : ""}`
          : `Punched: ${names}. ${n} of ${STOPS.length}.`,
      );
    };
    const arm = (stop: Stop) => {
      if (timers.has(stop) || document.hidden) return;
      if (state.since[stop] === undefined) return;
      timers.set(
        stop,
        window.setTimeout(() => run(stop), DWELL_MS),
      );
    };
    const disarm = (stop: Stop) => {
      const t = timers.get(stop);
      if (t !== undefined) window.clearTimeout(t);
      timers.delete(stop);
    };
    const vis = (stop: Stop, v: boolean) => {
      seen.set(stop, v);
      state = onVisibility(state, stop, v, Date.now());
      if (v) arm(stop);
      else disarm(stop);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const stop = (e.target as HTMLElement).dataset.jsStop as Stop;
          if (!STOPS.includes(stop)) continue;
          vis(
            stop,
            e.isIntersecting &&
              mostlyVisible(
                e.intersectionRatio,
                e.intersectionRect.height,
                window.innerHeight,
              ),
          );
        }
      },
      { threshold: THRESHOLDS },
    );
    document
      .querySelectorAll<HTMLElement>("[data-js-stop]")
      .forEach((el) => io.observe(el));

    // A hidden tab pauses every timer and forgets partial dwell; coming back restarts it for what is still on screen.
    const onHide = () => {
      if (document.hidden) {
        for (const s of [...timers.keys()]) disarm(s);
        for (const s of STOPS)
          state = onVisibility(state, s, false, Date.now());
      } else {
        for (const [s, v] of seen) if (v) vis(s, true);
      }
    };
    document.addEventListener("visibilitychange", onHide);

    const band = document.querySelector("[data-js-signoff]");
    const bio = band
      ? new IntersectionObserver(([e]) => setAtSignoff(e.isIntersecting))
      : null;
    if (band) bio?.observe(band);

    const show = () => {
      storeFor("ticketOff").store.del(STORE.ticketOff);
      setSay("");
      setOff(false);
      setOpen(true);
    };
    window.addEventListener(EVENTS.ticket, show);

    return () => {
      io.disconnect();
      bio?.disconnect();
      for (const s of [...timers.keys()]) disarm(s);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener(EVENTS.ticket, show);
    };
  }, [nextTitle]);

  // Esc closes the popover. Focus goes back to the tab only when it was inside the card.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      const inside = root.current?.contains(document.activeElement);
      setOpen(false);
      if (inside) tab.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const n = punched.length;
  const mask = holes(punched);
  const dismiss = () => {
    storeFor("ticketOff").store.set(STORE.ticketOff, "1");
    // the cross is about to unmount: hand focus to a visible control just above it in the sidebar, never to <body>.
    // The "More about me" summary only exists on phones; on a desk the last visible link or button before the ticket.
    const near = [
      ...(root.current
        ?.closest("aside")
        ?.querySelectorAll<HTMLElement>("summary, a[href], button") ?? []),
    ].filter(
      (el) => !root.current?.contains(el) && el.getClientRects().length > 0,
    );
    (near.find((el) => el.tagName === "SUMMARY") ?? near.at(-1))?.focus();
    setSay("Journey ticket hidden for this visit.");
    setOpen(false);
    setOff(true);
  };

  return (
    <section
      ref={root}
      className="jt"
      aria-label={off ? undefined : "Journey ticket"}
      data-off={off ? "true" : "false"}
      data-open={open ? "true" : "false"}
      data-hide-tab={atSignoff ? "true" : "false"}
      data-done={done ? "true" : "false"}
      data-animate={animate ? "true" : "false"}
    >
      <p className="vh" role="status">
        {say}
      </p>
      {off ? null : (
        <>
          <button
            ref={tab}
            type="button"
            className="jt-tab"
            aria-expanded={open}
            aria-controls="jt-card"
            onClick={() => setOpen((o) => !o)}
          >
            <span className="vh">Journey ticket, </span>
            {n}/{total}
          </button>
          <div className="jt-card" id="jt-card">
            <div className="jt-turn">
              <div className="jt-face jt-front" style={mask} inert={done}>
                <div className="jt-top">
                  <span className="jt-kind">Journey ticket</span>
                  <button
                    type="button"
                    className="jt-x"
                    onClick={dismiss}
                    aria-label="Hide the journey ticket"
                  >
                    <svg viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2 2L10 10M10 2L2 10" />
                    </svg>
                  </button>
                </div>
                <p className="jt-route">{route.join(" → ")}</p>
                <p className="jt-count">
                  {n} of {total} sections read
                </p>
                <ol className="jt-holes" aria-hidden="true">
                  {STOPS.map((s) => (
                    <li
                      key={s}
                      data-punched={punched.includes(s) ? "true" : "false"}
                    />
                  ))}
                </ol>
              </div>
              <div
                className="jt-face jt-back"
                style={holes([...STOPS])}
                inert={!done}
              >
                <div className="jt-top">
                  <span className="jt-kind">Next station</span>
                  <button
                    type="button"
                    className="jt-x"
                    onClick={dismiss}
                    aria-label="Hide the journey ticket"
                  >
                    <svg viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2 2L10 10M10 2L2 10" />
                    </svg>
                  </button>
                </div>
                {next ? <p className="jt-next">{next.title}</p> : null}
                {next?.disclaimer ? (
                  <p className="jt-note">{next.disclaimer}</p>
                ) : null}
                <a className="jt-link" href="/now">
                  {caption}
                </a>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
