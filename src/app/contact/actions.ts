"use server";
// The contact form's one Server Action. Every export of a server-action file is a public POST endpoint, so this file
// exports exactly one function. It never logs, never returns provider text and never echoes anything the visitor sent
// except their own validated values (so the form can show them again).
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { contactConfigured, validateNote } from "@/lib/contact";
import type { NoteState } from "@/lib/contact";

const FIELDS = ["title", "body", "name", "email", "label", "website"] as const;
const TIMEOUT_MS = 5000;

export async function sendNote(
  _prev: NoteState,
  form: FormData,
): Promise<NoteState> {
  const input: Record<string, string | undefined> = {};
  for (const key of FIELDS) {
    const v = form.get(key);
    input[key] = typeof v === "string" ? v : undefined;
  }
  // The honeypot: people never see it, so anything in it is a bot. It is told it worked and nothing is stored.
  if (input.website) return { status: "sent" };

  const v = validateNote(input);
  if (!v.ok) return { status: "invalid", errors: v.errors, values: v.values };

  const env = process.env;
  if (!contactConfigured(env)) return { status: "fallback", values: v.note };

  // The visitor's IP never leaves this function: only its keyed hash, for the database's per-IP rate limit.
  const h = await headers();
  const ip =
    h.get("x-real-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const ipHash = createHmac("sha256", env.CONTACT_HASH_SECRET!)
    .update(ip)
    .digest("hex");

  const { label, title, name, email, body } = v.note;
  const base = env.SUPABASE_URL!.trim().replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/rest/v1/contact_messages`, {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY!.trim(),
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        topic: label,
        title,
        name,
        email,
        body,
        ip_hash: ipHash,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 201) return { status: "sent" };
  } catch {
    // network error or timeout: the visitor gets the email card below
  }
  return { status: "fallback", values: v.note };
}
