// "Things I can put a number on": a page from his exercise book (design v3 §5.5). The heading stays on night; the
// numbers are ink on the notebook page, one row per fact, Vedantu first and the quiet KnowAi row last. Every number
// comes through a FactId (src/lib/home.ts).
import { ledgerRows } from "@/lib/home";
import { FactValue } from "./fact-value";

export function Numbers() {
  return (
    <section id="numbers" className="numbers" aria-labelledby="numbers-h" data-js-stop="numbers">
      <h2 id="numbers-h" className="sec-h">
        Things I can put a number on
      </h2>
      <ol className="ledger">
        {ledgerRows().map((r) => (
          <li key={r.text} className={r.quiet ? "quiet" : undefined}>
            <b>
              <FactValue value={r.big} />
            </b>
            <span>{r.text}</span>
            <a href={r.href}>{r.link}</a>
          </li>
        ))}
      </ol>
    </section>
  );
}
