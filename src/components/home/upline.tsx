// The up line (design v3 §5.11, §6.3): three station boards on the old map symbol for a railway, from where he is from
// to where he is now. English only (Mayank, 2026-12-01). Board names are title case in the HTML and uppercased by CSS,
// so screen readers say "Deoghar", not letters. The boards are not links, carry no codes, PINs or elevations, and
// nothing moves. Pure CSS: the posts are pseudo-elements and the line is a repeating gradient.
import { copy } from "@content/site";

export function Upline() {
  return (
    <div className="upline" data-js-stop="upline">
      <h3 className="vh">Where I&apos;ve been</h3>
      <ol>
        {copy.upline.map((s) => (
          <li key={s.en}>
            <b className="board">{s.en}</b>
            <small>
              <b>{s.place}</b>
              {s.caption}
            </small>
          </li>
        ))}
      </ol>
    </div>
  );
}
