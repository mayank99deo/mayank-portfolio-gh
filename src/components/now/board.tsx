// The Projects board: three columns of plates (To do, In progress, Done). In progress carries the LED (static).
// A card is a link when its item has a project, and carries that project's disclaimer under its title.
import { TrackTag } from "@/components/shell/track-tag";
import type { BoardCard } from "@/lib/board";

const TITLES = {
  "up-next": "To do",
  "in-progress": "In progress",
  shipped: "Done",
} as const;

export function Board({
  columns,
}: {
  columns: { key: keyof typeof TITLES; items: BoardCard[] }[];
}) {
  return (
    <div className="now-board">
      {columns.map((col) => (
        <section
          key={col.key}
          className="board-col"
          aria-labelledby={`col-${col.key}`}
        >
          <h2
            id={`col-${col.key}`}
            className={col.key === "in-progress" ? "live" : undefined}
          >
            {TITLES[col.key]}
            <span className="counter">{col.items.length}</span>
          </h2>
          <ul>
            {col.items.map((it) => {
              const body = (
                <>
                  <span className="bc-title">{it.title}</span>
                  {it.disclaimer ? (
                    <span className="bc-note">{it.disclaimer}</span>
                  ) : null}
                  <span className="bc-meta">
                    {it.track ? <TrackTag track={it.track} /> : null}
                    {it.since ? <span>{it.since}</span> : null}
                  </span>
                </>
              );
              return (
                <li key={it.title}>
                  {it.href ? (
                    <a className="bcard" href={it.href}>
                      {body}
                    </a>
                  ) : (
                    <div className="bcard">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
