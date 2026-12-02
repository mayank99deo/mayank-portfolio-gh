// "Meet me in 47 seconds": his Meet Mayank reel, right after the README (spec §3, 2026-12-02). The title sits where
// every Home section's heading sits; under it a 9:16 player in the certificate wall's thin frame (3 px ink, steel
// hairline, paper shadow) beside his line and what the reel covers, as a ruled list. The frame's size is fixed before anything loads, the video waits for a click
// (preload="none"), and the poster is a small local WebP. Without JS the island hides and a native <video controls>
// plays instead (the <noscript> below). Words about him come from copy.meetReel; the labels here are UI.
import { copy } from "@content/site";
import { ReelPlayer } from "@/components/islands/reel-player";
import type { ReelLabels } from "@/components/islands/reel-player";

const LABELS: ReelLabels = {
  play: "Play",
  pause: "Pause",
  replay: "Replay",
  mute: "Mute",
  unmute: "Unmute",
  full: "Full screen",
  exitFull: "Exit full screen",
  seek: "Seek",
  at: "{t} of {d} seconds",
  playing: "Playing",
  paused: "Paused",
  ended: "Finished",
  muted: "Muted",
  sound: "Sound on",
};

const DESC = "meet-desc";

export function MeetReel() {
  const r = copy.meetReel;
  return (
    <section id="meet" className="meet" aria-labelledby="meet-h">
      <div className="meet-grid">
        <h2 id="meet-h" className="sec-h meet-h">
          {r.title}
        </h2>
        <p className="meet-cap">{r.caption}</p>
        <div className="meet-stage">
          <ReelPlayer
            src={r.src}
            poster={r.poster}
            width={r.width}
            height={r.height}
            title={r.title}
            duration={r.durationS}
            describedBy={DESC}
            labels={LABELS}
          />
          <noscript>
            <video
              className="rp-native"
              src={r.src}
              poster={r.poster}
              width={r.width}
              height={r.height}
              preload="none"
              controls
              playsInline
              aria-describedby={DESC}
            />
          </noscript>
        </div>
        <div className="meet-more">
          <h3 className="meet-sub">In this reel</h3>
          <ul className="meet-list">
            {r.covers.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="meet-note">{r.note}</p>
          {/* read as the player's description only (aria-describedby reaches hidden text), so it isn't heard twice */}
          <p id={DESC} hidden>
            {r.description}
          </p>
        </div>
      </div>
    </section>
  );
}
