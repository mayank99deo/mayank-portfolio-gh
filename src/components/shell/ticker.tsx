// The sign-off ticker's server half: the one list screen readers get (announced once, never animated) and the same
// lines drawn visibly as a static list for reduced motion and no-JS. The moving text is the island's, aria-hidden.
import { tickerLines } from "@/lib/career";
import { TickerMotion } from "../islands/ticker-motion";

export function Ticker() {
  const lines = tickerLines();
  return (
    <>
      <ul className="vh" aria-label="Where Mayank has worked and built">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <ul className="tk-static" aria-hidden="true">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <noscript>
        <style>{".tk-static{display:block}"}</style>
      </noscript>
      <TickerMotion lines={lines} />
    </>
  );
}
