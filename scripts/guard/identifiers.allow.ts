// Phone numbers Mayank has approved for publication: his own number, published with his consent (2026-11-30).
// Ten digits, without the +91, 91 or 0 prefix. Every other phone number still fails (G14, G15, commit messages),
// and JSON-LD carries no telephone at all (G10). PIN codes, roll numbers, staff IDs and other emails are unchanged.
export const approvedPhones: readonly string[] = ["7004369269"];

/** True when the ten digits of a phone match (separators ignored, prefix already stripped) are approved. */
export function phoneApproved(tenDigits: string): boolean {
  return approvedPhones.includes(tenDigits.replace(/[^0-9]/g, ""));
}
