import type { TimelineItem } from "./schema.ts";

export const timeline: TimelineItem[] = [
  {
    id: "ks-launch",
    title: "Kisan Saathi launch event",
    track: "build",
    framing: "past-venture",
    kind: "milestone",
    start: "2026-05-22",
    ref: "kisan-saathi",
  },
  {
    id: "knowai-launch",
    title: "KnowAi launch",
    track: "create",
    framing: "creator",
    kind: "milestone",
    start: "2026-11-01",
    ref: "knowai",
  },
  {
    id: "jee-2022",
    title: "JEE 2022",
    framing: "education",
    kind: "milestone",
    start: "2022",
  },
  {
    id: "robocon-2024",
    title: "DD Robocon 2024",
    track: "build",
    framing: "personal",
    kind: "milestone",
    start: "2024",
    ref: "dd-robocon-2024",
  },
  {
    id: "bit-mesra",
    title: "BIT Mesra",
    framing: "education",
    kind: "span",
    start: "2022",
    end: "2026",
  },
];
