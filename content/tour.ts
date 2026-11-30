import type { TourNote } from "./schema.ts";

export const tour: TourNote[] = [
  {
    page: "/",
    anchorId: "readme",
    about: "this README",
    body: "This page works like a GitHub profile: me on the left, my work on the right. You don't need to know GitHub to read it.",
  },
  {
    page: "/",
    anchorId: "pinned",
    about: "Pinned",
    body: "The six things I'd show you first. Pick Build, Automate or Create and the page re-sorts around it.",
  },
  {
    page: "/",
    anchorId: "graph",
    about: "the graph",
    body: "Each square is a day, coloured like a resistor: brown is one thing running, red two, orange three, yellow four or more. The circled days are launches.",
  },
  {
    page: "/",
    anchorId: "feed",
    about: "Month by month",
    body: "The same story as a list, newest first. Undated side builds live on the Work tab.",
  },
];
