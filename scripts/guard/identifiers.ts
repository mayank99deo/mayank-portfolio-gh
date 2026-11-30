import { phoneApproved } from "./identifiers.allow.ts";
import { normalize } from "./terms.ts";

// Built-in personal identifier patterns: phone numbers, PIN codes, roll numbers, staff IDs and email addresses.
// Matching runs on normalized text (NFKC, lowercase, dashes folded), so full-width digits and odd dashes count too.

export type IdentifierKind = "phone" | "pin" | "roll" | "staff-id" | "email";

export const IDENTIFIER_LABEL: Record<IdentifierKind, string> = {
  phone: "phone number",
  pin: "PIN code near a place name",
  roll: "roll-number shape",
  "staff-id": "staff-ID shape",
  email: "email address not on the allowlist",
};

/** The only addresses that may appear: the public contact address and the commit identities. */
const EMAIL_EXACT = new Set(["mayank29deo@gmail.com", "noreply@anthropic.com"]);
const EMAIL_DOMAIN_OK = (domain: string) =>
  domain === "users.noreply.github.com";

// A PIN code only counts near one of these words (about 40 characters either side).
const PLACE_WORDS = [
  "pin",
  "pincode",
  "pin code",
  "postal",
  "postcode",
  "zip",
  "zipcode",
  "india",
  "jharkhand",
  "deoghar",
  "ranchi",
  "mesra",
  "bihar",
  "patna",
  "jamshedpur",
  "dhanbad",
  "bokaro",
  "kolkata",
  "bangalore",
  "bengaluru",
  "karnataka",
  "delhi",
  "mumbai",
  "hyderabad",
  "pune",
];
const PLACE = new RegExp(`(?<![a-z])(?:${PLACE_WORDS.join("|")})(?![a-z])`);
const WINDOW = 40;

// Ten digits starting 6-9, with an optional +91, 91 or 0 prefix; single spaces or hyphens between digit groups.
const PHONE =
  /(?<![\w.+])(?:\+?91[ -]?|0[ -]?)?([6-9](?:[ -]?\d){9})(?!\w|\.\d)/g;
// Six digits starting 1-9, optionally split three and three by a space.
const PIN = /(?<![\w.,])[1-9]\d{2} ?\d{3}(?!\w|[.,]\d)/g;
// Letters, slash, digits, slash, digits.
const ROLL = /(?<![\w/])[a-z]{2,10}\/\d{3,8}\/\d{2,4}(?![\w/])/g;
// emp, employee or staff, then id, no, number, code or #, then three or more digits (an optional short letter prefix).
const STAFF =
  /(?<![a-z0-9])(?:employee|emp|staff)[ ._-]*(?:id|no|num|number|code|#)(?![a-z])[ .:#-]*(?:[a-z]{1,3}[ -]?)?\d{3,}(?!\d)/g;
const EMAIL =
  /[a-z0-9._%+-]+@([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})(?![a-z0-9-])/g;

export interface IdentifierHit {
  kind: IdentifierKind;
  index: number; // offset in the normalized text
  length: number;
}

/** Every phone-shaped match; `approved` marks the published number (identifiers.allow.ts). */
function phoneMatches(n: string): (IdentifierHit & { approved: boolean })[] {
  const out: (IdentifierHit & { approved: boolean })[] = [];
  PHONE.lastIndex = 0;
  for (let m = PHONE.exec(n); m; m = PHONE.exec(n)) {
    // Every digit group needs two or more digits, so spaced single digits (SVG paths, lists) do not count.
    if (m[1].split(/[ -]/).every((g) => g.length >= 2))
      out.push({
        kind: "phone",
        index: m.index,
        length: m[0].length,
        approved: phoneApproved(m[1]),
      });
    else PHONE.lastIndex = m.index + 1;
  }
  return out;
}

function simpleHits(
  n: string,
  re: RegExp,
  kind: IdentifierKind,
  keep: (m: RegExpExecArray) => boolean = () => true,
): IdentifierHit[] {
  const out: IdentifierHit[] = [];
  re.lastIndex = 0;
  for (let m = re.exec(n); m; m = re.exec(n))
    if (keep(m)) out.push({ kind, index: m.index, length: m[0].length });
  return out;
}

/** Identifier hits in a text, phone numbers first; a PIN inside a phone number is not reported twice. */
export function findIdentifiers(text: string): IdentifierHit[] {
  const n = normalize(text);
  const matches = phoneMatches(n);
  const phones: IdentifierHit[] = matches
    .filter((p) => !p.approved)
    .map(({ kind, index, length }) => ({ kind, index, length }));
  // Blank out every phone number, the approved one included, before looking for PIN codes.
  let rest = n;
  for (const p of matches)
    rest =
      rest.slice(0, p.index) +
      " ".repeat(p.length) +
      rest.slice(p.index + p.length);
  const pins = simpleHits(rest, PIN, "pin", (m) =>
    PLACE.test(
      rest.slice(Math.max(0, m.index - WINDOW), m.index + m[0].length + WINDOW),
    ),
  );
  const emails = simpleHits(n, EMAIL, "email", (m) => {
    const addr = m[0];
    return !EMAIL_EXACT.has(addr) && !EMAIL_DOMAIN_OK(m[1]);
  });
  return [
    ...phones,
    ...pins,
    ...simpleHits(n, ROLL, "roll"),
    ...simpleHits(n, STAFF, "staff-id"),
    ...emails,
  ];
}

/** The kinds found, one entry per hit. */
export function identifierKinds(text: string): IdentifierKind[] {
  return findIdentifiers(text).map((h) => h.kind);
}

/** Replaces every identifier hit with bullets. Untouched when there is no hit, otherwise normalized. */
export function redactIdentifiers(text: string): string {
  const hits = findIdentifiers(text);
  if (hits.length === 0) return text;
  let n = normalize(text);
  for (const h of hits)
    n =
      n.slice(0, h.index) + "•".repeat(h.length) + n.slice(h.index + h.length);
  return n;
}

/** How many times the approved phone number appears, in any formatting (tel: links included). */
export function approvedPhoneHits(text: string): number {
  return phoneMatches(normalize(text)).filter((p) => p.approved).length;
}
