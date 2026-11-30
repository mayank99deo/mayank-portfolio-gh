import type { Channel, Reel } from "./schema.ts";

// No links and no platforms until Mayank supplies them.
export const channels: Channel[] = [
  {
    slug: "knowai",
    name: "KnowAi",
    blurb:
      "Hinglish reels that walk people in tier-2 and tier-3 India through building websites, apps and automations with AI, step by step.",
    status: "live",
  },
  {
    slug: "trading-kar",
    name: "trading_kar",
    blurb:
      "Hinglish stock-market infotainment that explains market moves, candles and strategies in plain language, and never gives buy or sell calls.",
  },
  {
    slug: "football",
    name: "Football channel",
    blurb: "Nostalgic moments, historic goals and how football games are made.",
  },
  {
    slug: "car-page",
    name: "Car page",
    blurb:
      "Short daily explainer reels for car enthusiasts, in a paper-cut visual style.",
  },
  {
    slug: "digital-mayank",
    name: "Digital Mayank",
    blurb: "A sticker-style avatar I drew myself, who appears in my reels.",
  },
];

export const reels: Reel[] = [];
