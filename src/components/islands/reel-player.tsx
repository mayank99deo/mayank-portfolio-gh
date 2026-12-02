"use client";
// The Meet Mayank player. First the poster with one big play button; after the click a slim bar (scrubber, play or
// pause, time, mute, full screen) that fades while the video plays and comes back on pointer move. CSS keeps it up
// while paused, under reduced motion and while keyboard focus is inside. Nothing downloads before the click
// (preload="none"), the sound is on only because the visitor pressed play, and nothing autoplays.
// Keys, only while focus is inside the player: Space or K play/pause, ←/→ 5 s, M mute, F full screen. The letters
// stay off when the visitor turned single-key shortcuts off (html[data-keys="off"]).
import { useEffect, useRef, useState } from "react";

export type ReelLabels = {
  play: string;
  pause: string;
  replay: string;
  mute: string;
  unmute: string;
  full: string;
  exitFull: string;
  seek: string;
  /** aria-valuetext of the scrubber: "{t}" and "{d}" are whole seconds. */
  at: string;
  playing: string;
  paused: string;
  ended: string;
  muted: string;
  sound: string;
};

type V = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

const clock = (s: number) => {
  const t = Math.floor(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

// Icon paths on a 24 grid: play, pause, speaker (+ waves or a cross), full screen in and out, replay.
const P = {
  play: "M8 5.5v13l10.5-6.5z",
  pause: "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z",
  spk: "M4 9.5v5h3.5L12 18V6L7.5 9.5z",
  wave: "M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4",
  off: "M15.5 9.5l5 5M20.5 9.5l-5 5",
  full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  exit: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5",
  again: "M5.6 9.5A7 7 0 1 1 5 13M5 4.5v5h5",
};
/** A filled path (d), a stroked one (s), or both. */
const Icon = ({ d, s }: { d?: string; s?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {d ? <path d={d} /> : null}
    {s ? <path className="ln" d={s} /> : null}
  </svg>
);

export function ReelPlayer({
  src,
  poster,
  width,
  height,
  title,
  duration,
  describedBy,
  labels: L,
}: {
  src: string;
  poster: string;
  width: number;
  height: number;
  title: string;
  duration: number;
  describedBy: string;
  labels: ReelLabels;
}) {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<V>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const hush = useRef(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(true);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [awake, setAwake] = useState(true);
  const [full, setFull] = useState(false);
  const [t, setT] = useState(0);
  const [d, setD] = useState(duration);
  const [say, setSay] = useState("");

  useEffect(() => {
    const b = box.current;
    if (!b) return;
    b.dataset.ready = ""; // hydrated: the big button works from here on
    const onFull = () => setFull(document.fullscreenElement === b);
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      document.removeEventListener("fullscreenchange", onFull);
      clearTimeout(hush.current);
    };
  }, []);

  /** The bar wakes up, and fades again after 2.5 s without the pointer moving. */
  const wake = () => {
    setAwake(true);
    clearTimeout(hush.current);
    hush.current = window.setTimeout(() => setAwake(false), 2500);
  };
  const play = () => {
    vid.current?.play().catch(() => {}); // a refused play leaves it paused: nothing to report beyond the state
    wake();
  };
  const toggle = () => (vid.current?.paused ? play() : vid.current?.pause());
  /** The big button goes away once pressed, so focus moves to the bar's play/pause button. */
  const start = () => {
    setStarted(true);
    play();
    requestAnimationFrame(() => btn.current?.focus());
  };
  const seek = (s: number) => {
    const v = vid.current;
    if (!v) return;
    v.currentTime = Math.min(Math.max(s, 0), d);
    setT(v.currentTime);
  };
  const mute = () => {
    const v = vid.current;
    if (v) v.muted = !v.muted;
  };
  const fullscreen = () => {
    const b = box.current;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (b?.requestFullscreen) b.requestFullscreen().catch(() => {});
    else vid.current?.webkitEnterFullscreen?.(); // iPhone: the system player
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    const tag = (e.target as HTMLElement).tagName;
    if (/^[a-z]$/.test(k) && document.documentElement.dataset.keys === "off")
      return;
    if (k === " " && tag === "BUTTON") return; // the button's own press
    if (k === " " || k === "k") (started ? toggle : start)();
    else if (!started) return;
    else if (k === "arrowleft" || k === "arrowright")
      seek((vid.current?.currentTime ?? 0) + (k === "arrowright" ? 5 : -5));
    else if (k === "m") mute();
    else if (k === "f") fullscreen();
    else return;
    e.preventDefault();
  };

  const pct = d > 0 ? (t / d) * 100 : 0;
  const whole = Math.round(d);
  const big = !started || ended;
  return (
    <div
      ref={box}
      className="rp"
      role="group"
      aria-label={title}
      aria-describedby={describedBy}
      tabIndex={-1}
      data-js-reel=""
      data-state={
        !started ? "idle" : ended ? "ended" : paused ? "paused" : "playing"
      }
      data-idle={started && !paused && !awake ? "" : undefined}
      onKeyDown={onKey}
      onPointerMove={started ? wake : undefined}
      onPointerDown={started ? wake : undefined}
    >
      <video
        ref={vid}
        className="rp-video"
        src={src}
        poster={poster}
        width={width}
        height={height}
        preload="none"
        playsInline
        onClick={started ? toggle : start}
        onPlay={() => {
          setPaused(false);
          setEnded(false);
          setSay(L.playing);
        }}
        onPause={() => {
          setPaused(true);
          setSay(L.paused);
        }}
        onEnded={() => {
          setEnded(true);
          setSay(L.ended);
        }}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onDurationChange={(e) => {
          const n = e.currentTarget.duration;
          if (Number.isFinite(n) && n > 0) setD(n);
        }}
        onVolumeChange={(e) => {
          const m = e.currentTarget.muted;
          setMuted(m);
          setSay(m ? L.muted : L.sound);
        }}
      />
      {big ? (
        // The name is set outright: a visually hidden span is out of the flow, so name-from-content would read
        // "Play : Meet me…". It starts with the visible word, so speech input still finds it.
        <button
          type="button"
          className="rp-big"
          aria-label={`${ended ? L.replay : L.play}: ${title}`}
          onClick={start}
        >
          {ended ? <Icon s={P.again} /> : <Icon d={P.play} />}
          {ended ? L.replay : L.play}
        </button>
      ) : null}
      {started ? null : (
        <span className="rp-len" aria-hidden="true">
          {clock(whole)}
        </span>
      )}
      <div className="rp-bar" hidden={!started}>
        <input
          className="rp-seek"
          type="range"
          min={0}
          max={d}
          step="any"
          value={t}
          aria-label={L.seek}
          aria-valuetext={L.at
            .replace("{t}", String(Math.floor(t)))
            .replace("{d}", String(whole))}
          style={{ "--p": `${pct}%` } as React.CSSProperties}
          onChange={(e) => seek(+e.currentTarget.value)}
        />
        <div className="rp-row">
          <button
            ref={btn}
            type="button"
            aria-label={paused ? L.play : L.pause}
            onClick={toggle}
          >
            <Icon d={paused ? P.play : P.pause} />
          </button>
          <span className="rp-time">
            {clock(ended ? whole : t)} / {clock(whole)}
          </span>
          <button
            type="button"
            aria-label={muted ? L.unmute : L.mute}
            onClick={mute}
          >
            <Icon d={P.spk} s={muted ? P.off : P.wave} />
          </button>
          <button
            type="button"
            aria-label={full ? L.exitFull : L.full}
            onClick={fullscreen}
          >
            <Icon s={full ? P.exit : P.full} />
          </button>
        </div>
      </div>
      <p className="vh" role="status">
        {say}
      </p>
    </div>
  );
}
