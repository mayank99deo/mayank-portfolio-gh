// A track as a shape and a name: ● Build, ■ Automate, ▲ Create, ◆ Analyse. Colour never carries it alone.
import { TRACK_LABEL } from "@/lib/track-order";
import type { Track } from "../../../content/schema";

export function TrackTag({ track }: { track: Track }) {
  return (
    <span className="pin-t">
      <i className={`g g-${track}`} aria-hidden="true" />
      {TRACK_LABEL[track]}
    </span>
  );
}
