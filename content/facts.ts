import type { Fact } from "./schema.ts";

// The whitelist of public numbers. Claims reach the site only through these ids.
export const facts = {
  "ks-model": { value: "95.4%", label: "accuracy across 102 disease classes (EfficientNet-B3)" },
  "ks-users": { value: "800+", label: "users" },
  "ks-prices": { value: "8,000+", label: "crowdsourced price entries" },
  "ks-launch": { value: "22 May 2026", label: "launch event" },
  "bit-top": { value: "Highest scorer", label: "8th semester, BIT Mesra" },
  "pin-hours": { value: "40–50 man-hours/week", label: "saved for a 20-person engineering team", short: "saved" },
  "ved-users": { value: "20,000+", label: "on-ground users reached by the WhatsApp nudge engine" },
  "ved-referral": {
    value: "₹1 Crore+",
    label: "business potential unlocked in a single month (referral automation, recognised by leadership)",
  },
  "ved-nudge": { value: "₹50 lakhs+", label: "revenue contributed in 50 days (WhatsApp nudge engine)" },
  "ved-refresh": { value: "~30 min → under 1 min", label: "sheet refresh time" },
  "ved-mailer": { value: "300+", label: "employees on the monthly target mailer" },
  "sail-eff": { value: "+2–3%", label: "distribution efficiency" },
  "bic-rev": { value: "₹8L → ₹22L", label: "revenue over 2 years" },
  "bic-yoy": { value: "60%", label: "YoY growth" },
  "wl-acc": { value: "98%", label: "measurement accuracy" },
  "wl-power": { value: "+20%", label: "power efficiency" },
  "wl-space": { value: "−40%", label: "space" },
  code: { value: "400+", label: "problems solved (LeetCode, GeeksforGeeks)" },
  jee: { value: "96th percentile", label: "JEE 2022, state scholarship" },
  knowai: { value: "100K+", label: "views within 5 days of launch", short: "views in 5 days", display: "subtle" },
  cgpa: { value: "7.12", label: "CGPA (absolute)" },
} as const satisfies Record<string, Fact>;

export type FactId = keyof typeof facts;
