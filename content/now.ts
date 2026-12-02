import type { Now } from "./schema.ts";

export const now: Now = {
  updated: "2026-11-28",
  items: [
    { title: "U-Cut", column: "in-progress", track: "build", project: "u-cut" },
    {
      title: "D-Human",
      column: "in-progress",
      track: "build",
      project: "d-human",
    },
    {
      title: "R&D in BIM automation",
      column: "in-progress",
      track: "automate",
      project: "bim-automation-suite",
    },
    {
      title: "A new KnowAi build series",
      column: "in-progress",
      track: "create",
      project: "knowai",
    },
    {
      title: "Groww autotrader",
      column: "up-next",
      track: "automate",
      project: "groww-autotrader",
    },
    {
      title: "KnowAi launch",
      column: "shipped",
      track: "create",
      since: "2026-11-01",
      project: "knowai",
    },
  ],
};
