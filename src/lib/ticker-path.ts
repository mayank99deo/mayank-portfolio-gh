// Geometry for the sign-off ticker: one clockwise rectangle around the band, and the copies of the text that run
// along it. Copy i starts one run further on and slides back one run, so the copies hand over seamlessly.
export const TICKER_PX_PER_S = 48;

/** Clockwise rectangle from the top-left corner, `inset` px in from the band's edge. */
export function perimeterPath(
  w: number,
  h: number,
  inset: number,
): { d: string; length: number } {
  const iw = Math.max(0, w - 2 * inset);
  const ih = Math.max(0, h - 2 * inset);
  const d = `M ${inset},${inset} H ${inset + iw} V ${inset + ih} H ${inset} Z`;
  return { d, length: 2 * (iw + ih) };
}

/** Enough copies to cover the loop, with one to spare (never fewer than two). */
export function copiesNeeded(perimeter: number, run: number): number {
  if (!(run > 0)) return 2;
  return Math.max(2, Math.ceil(perimeter / run) + 1);
}

/** Copy i runs from i·run to (i−1)·run. */
export function offsets(
  run: number,
  copies: number,
): { from: number; to: number }[] {
  return Array.from({ length: copies }, (_, i) => ({
    from: i * run,
    to: (i - 1) * run,
  }));
}

/** Seconds for one run to slide by its own length. */
export function durationS(run: number): number {
  return run / TICKER_PX_PER_S;
}
