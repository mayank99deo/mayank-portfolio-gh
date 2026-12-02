import type { SkillGroup } from "./schema.ts";

// Skills for About and Resume, grouped as on the latest resume. Chips only: no levels, bars or percentages.
export const skills: SkillGroup[] = [
  { name: "Languages", items: ["Python", "C", "C++", "JavaScript", "SQL", "HTML"] },
  {
    name: "Automation and AI",
    items: ["Revit API", "pyRevit", "MCP connectors", "Claude Code", "Google Apps Script", "WATI API"],
  },
  {
    name: "Frameworks and libraries",
    items: ["React", "React Native Web", "Vite", "Node.js", "TensorFlow.js", "Pandas", "NumPy"],
  },
  {
    name: "Tools",
    items: ["Autodesk Revit", "Vercel", "Power BI", "MATLAB", "GitHub", "VS Code", "Jupyter"],
  },
];
