// His clock for the sidebar: "11:04 pm in India". Pure, so the island and the tests share it.
const FORMAT = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

/** "11:04 pm in India". Engines differ on the space before am/pm (U+202F, U+00A0) and on dots ("p.m."): normalised. */
export function indiaTime(d: Date): string {
  const t = FORMAT.format(d)
    .replace(/[  ]/g, " ")
    .replace(/\s?([ap])\.?m\.?$/i, " $1m")
    .toLowerCase();
  return `${t} in India`;
}
