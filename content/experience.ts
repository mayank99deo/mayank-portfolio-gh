import type { Education, Experience } from "./schema.ts";

// Newest first. Pinnacle stays at capability level; numbers come only from outcomes (facts.ts).
export const experience: Experience[] = [
  {
    org: "Pinnacle Infotech",
    role: "Executive Engineer, Product & R&D (BIM)",
    framing: "employer",
    confidentiality: "capability-only",
    dates: { start: "2026-07", end: "present" },
    bullets: [
      "Builds internal products for the BIM vertical in the R&D team, pairing Revit API and pyRevit automation with AI-assisted tooling.",
      "Connects Revit to Claude through an MCP integration, bringing AI-assisted automation inside Revit and piping model data into dashboards and sheets.",
      "Applies AI to panel-schedule phase balancing, taken from a web prototype to an in-Revit pilot for the team.",
      "Prototypes a submittal-to-family pipeline that turns manufacturer submittals into parametric Revit families, and a pyRevit extension that automates tag placement and alignment on dense shop drawings.",
    ],
    outcomes: [{ fact: "pin-hours" }],
  },
  {
    org: "Vedantu",
    role: "Product & Growth",
    framing: "past-role",
    confidentiality: "public",
    dates: { start: "2026-02", end: "2026-06" },
    bullets: [
      "Built and shipped an offline referral automation pipeline end to end on WATI and Google Apps Script, with self-serve reward claims; recognised by leadership for the business potential it unlocked.",
      "Built the WhatsApp nudge engine from scratch over six iteration cycles, across demo reminders, counsellor follow-ups and staff nudges.",
      "Owned live operational sheets and built CRM-to-sheet pipelines, cutting refresh latency with batched writes and bounded range clears.",
      "Ran weekly root-cause analyses across learning centres with a three-lens framework (leak detection, data triangulation, tech-versus-ops sorting), closing high-impact cases such as a demo-to-walk-in drop traced to a scheduled-job error and hotfixed.",
      "Automated a monthly target mailer and daily and weekly performance digests.",
    ],
    outcomes: [
      { fact: "ved-referral" },
      { fact: "ved-nudge" },
      { fact: "ved-users" },
      { fact: "ved-refresh" },
      { fact: "ved-mailer" },
    ],
  },
  {
    org: "Riverline",
    role: "Product & Strategy",
    framing: "past-role",
    confidentiality: "public",
    dates: { start: "2026-01", end: "2026-01" },
    bullets: [
      "Supported data-backed product decisions, turning user and operational insights into product recommendations.",
    ],
  },
  {
    org: "Steel Authority of India Limited (SAIL)",
    role: "Technical Intern",
    framing: "past-role",
    confidentiality: "public",
    dates: { start: "2025-05", end: "2025-07" },
    bullets: [
      "Built data-monitoring dashboards to visualise and optimise SAIL's distribution network.",
      "Integrated front-end tools with Python and REST API pipelines to find bottlenecks.",
    ],
    outcomes: [{ fact: "sail-eff" }],
  },
  {
    org: "Biryani In Cage, Deoghar",
    role: "Operations Lead",
    framing: "past-role",
    confidentiality: "public",
    dates: { start: "2022-08", end: "2025-03" },
    bullets: [
      "Owned end-to-end business analytics across supply chain and channel performance.",
      "Built Power BI dashboards on growth, demand trends and inventory turnover.",
      "Used forecasting and variance analysis to cut wastage and tune the menu across Zomato and Swiggy.",
      "Later built the restaurant's web app.",
    ],
    outcomes: [{ fact: "bic-rev" }, { fact: "bic-yoy" }],
  },
];

export const education: Education[] = [
  {
    institution: "BIT Mesra",
    programme: "B.Tech, Electrical & Electronics Engineering",
    score: "cgpa",
    start: "2022",
    end: "2026",
  },
];
