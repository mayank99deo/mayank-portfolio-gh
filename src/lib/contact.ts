// The contact form's rules, shared by the Server Action and the form island. Pure and browser-safe: no content, no
// Node built-ins, no env reads of its own (callers pass the env in).
import type { ContactLabelId } from "../../content/schema.ts";

export const LABEL_IDS = [
  "hello",
  "collaborate",
  "build",
  "question",
] as const satisfies readonly ContactLabelId[];

export type Field = "title" | "body" | "name" | "email" | "label";
export type FieldError = "missing" | "short" | "long" | "invalid";

export interface NoteValues {
  title: string;
  body: string;
  name: string;
  email: string;
  label: ContactLabelId;
}

export type NoteState =
  | { status: "idle" }
  | {
      status: "invalid";
      errors: Partial<Record<Field, FieldError>>;
      values: NoteValues;
    }
  | { status: "sent" }
  | { status: "fallback"; values: NoteValues };

/** Inclusive length limits in characters, the same as the table's checks. */
export const LIMITS = {
  title: { min: 3, max: 120 },
  body: { min: 10, max: 5000 },
  name: { min: 1, max: 80 },
  email: { min: 3, max: 254 },
} as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Characters, not UTF-16 units, so an emoji counts once (as Postgres char_length does). */
function chars(s: string): number {
  return Array.from(s).length;
}

function lengthError(
  value: string,
  limit: { min: number; max: number },
): FieldError | undefined {
  if (value === "") return "missing";
  const n = chars(value);
  if (n < limit.min) return "short";
  if (n > limit.max) return "long";
  return undefined;
}

function isLabel(s: string): s is ContactLabelId {
  return (LABEL_IDS as readonly string[]).includes(s);
}

export function validateNote(input: Record<string, string | undefined>):
  | { ok: true; note: NoteValues }
  | {
      ok: false;
      errors: Partial<Record<Field, FieldError>>;
      values: NoteValues;
    } {
  const text = (k: string) => (input[k] ?? "").trim();
  const rawLabel = text("label");
  const values: NoteValues = {
    title: text("title"),
    body: text("body"),
    name: text("name"),
    email: text("email"),
    label: isLabel(rawLabel) ? rawLabel : "hello",
  };

  const errors: Partial<Record<Field, FieldError>> = {};
  for (const field of ["title", "body", "name"] as const) {
    const e = lengthError(values[field], LIMITS[field]);
    if (e) errors[field] = e;
  }
  // The length check runs before the pattern, so the pattern only ever sees a short string.
  const email = lengthError(values.email, LIMITS.email);
  if (email === "missing" || email === "long") errors.email = email;
  else if (email === "short" || !EMAIL.test(values.email))
    errors.email = "invalid";
  if (rawLabel !== "" && !isLabel(rawLabel)) errors.label = "invalid";

  return Object.keys(errors).length
    ? { ok: false, errors, values }
    : { ok: true, note: values };
}

/** True when the form can store messages: the database URL, its publishable key and the IP-hash secret are all set. */
export function contactConfigured(
  env: Record<string, string | undefined>,
): boolean {
  return [
    env.SUPABASE_URL,
    env.SUPABASE_PUBLISHABLE_KEY,
    env.CONTACT_HASH_SECRET,
  ].every((v) => !!v?.trim());
}

/** A mailto with the address and a generic subject only: nothing the visitor typed ever goes into a URL. */
export function mailtoHref(email: string): string {
  return `mailto:${email}?subject=Hello%20from%20your%20site`;
}
