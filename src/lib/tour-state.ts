// Notes from Mayank: the tour's state, kept pure so the island stays small and the rules are tested here.
//   on    the keynotes show (the header's Notes button is pressed);
//   open  the notes open now, most recently opened last, so Esc closes them newest first, whatever the page order;
//   read  every note opened at least once, for the header's "n of 4 read".
// Notes are numbered as their keynotes are, from 1. Every function returns a new state.

export interface TourState {
  on: boolean;
  open: number[];
  read: number[];
}

/** Turns the tour on or off. Off closes every note; what was read stays read. */
export function setOn(s: TourState, on: boolean): TourState {
  return { on, open: on ? s.open : [], read: s.read };
}

/** Opens a closed note (on top, marked read) or closes an open one. */
export function toggleNote(s: TourState, i: number): TourState {
  if (s.open.includes(i)) return { ...s, open: s.open.filter((n) => n !== i) };
  return {
    ...s,
    open: [...s.open, i],
    read: s.read.includes(i) ? s.read : [...s.read, i],
  };
}

/** Closes the most recently opened note, and says which one it was so its keynote can take focus back. */
export function closeLatest(s: TourState): {
  state: TourState;
  closed?: number;
} {
  if (!s.open.length) return { state: s };
  return {
    state: { ...s, open: s.open.slice(0, -1) },
    closed: s.open[s.open.length - 1],
  };
}

/** "1 of 4 read". */
export function readLabel(s: TourState, total: number): string {
  return `${new Set(s.read).size} of ${total} read`;
}

/** What the status line says when note i opens: its words, then the count. Nothing when note i is not open. */
export function announcement(
  s: TourState,
  i: number,
  words: string,
  total: number,
): string {
  return s.open.includes(i) ? `${words} ${readLabel(s, total)}.` : "";
}
