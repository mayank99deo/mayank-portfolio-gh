// The story as an ordered list on the up line: a station board before the chapters that have one (the village, the
// shop floor and the through-line), then each chapter with its period, paragraphs and project link.
import type { ChapterModel } from "@/lib/about";

export function Spine({ chapters }: { chapters: ChapterModel[] }) {
  return (
    <ol className="spine">
      {chapters.map((c) => (
        <li key={c.id} id={c.id}>
          {c.station ? (
            <p className="spine-board">
              <b className="board">{c.station.en}</b>
              <small>{c.station.place}</small>
            </p>
          ) : null}
          <h2>{c.title}</h2>
          {c.period ? <p className="spine-period">{c.period}</p> : null}
          {c.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {c.link ? (
            <p className="spine-link">
              <a href={c.link.href}>{c.link.title}</a>
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
