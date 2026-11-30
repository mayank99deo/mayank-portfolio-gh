// Notes from Mayank (Alph §3; design v3 §5.4): a numbered keynote beside a section and the paper slip it opens. Both
// are server-rendered from /content's tour; the tour island (islands/tour.tsx) shows the keynotes, opens and closes
// the slips and keeps the header's count. With the tour off, or without JS, neither is shown and nothing else changes.
import { tour } from "@content/tour";
import { Face } from "@/components/profile/face";

function noteFor(anchorId: string) {
  const note = tour.find((n) => n.anchorId === anchorId);
  if (!note) throw new Error(`tour: no note for "${anchorId}"`);
  return note;
}

/** The numbered circle. A typed numeral (Archivo), never Kalam: it is a button, and Kalam's "1" reads as "/". */
export function Keynote({ anchorId, n }: { anchorId: string; n: number }) {
  const note = noteFor(anchorId);
  return (
    <button
      className="keynote"
      type="button"
      data-js-keynote={n}
      aria-expanded="false"
      aria-controls={`note-${anchorId}`}
      aria-label={`Note ${n} from Mayank, about ${note.about}`}
    >
      {n}
    </button>
  );
}

/**
 * The slip: his face, the note, his signature in ballpoint. Non-modal; it never takes focus. A visually hidden heading
 * names it for screen readers browsing by heading (Alph §3); the tour island reads its words out when it opens.
 */
export function NoteSlip({ anchorId }: { anchorId: string }) {
  const note = noteFor(anchorId);
  return (
    <div className="slip note-slip" id={`note-${anchorId}`} hidden>
      <h3 className="vh">Note from Mayank, about {note.about}</h3>
      <Face />
      <p>{note.body}</p>
      <span className="sig">— Mayank</span>
    </div>
  );
}
