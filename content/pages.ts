import type { Pages } from "./schema.ts";

// Page copy for /work, the repository pages, /creator, /about, /now and /contact. Scanned like `copy` in site.ts:
// every rule applies to every string here, whatever the page. Numbers appear only as written on the fact sheet.
export const pages: Pages = {
  work: {
    lead: "Things I've built, at work and on my own. Pick a track or a kind of work to narrow it down.",
  },
  repo: {
    archived: "This project is archived. The code stays open source.",
    internal: "Built at Pinnacle Infotech. Shown at capability level, with diagrams instead of screenshots.",
  },
  creator: {
    wallEmpty:
      "The wall is being hung. Reels from KnowAi, trading_kar, the football and car pages and Digital Mayank land here soon.",
    collabs: "Reels for Deoghar businesses I'm close to, like Kailash Bhojnalaya and Biryani In Cage.",
    // The site's one Hinglish line, on /creator only.
    tape: "Agli reel mein milte hain.",
    film: {
      title: "A short film",
      logline:
        "A Mumbai software engineer, laid off by AI, goes home to a village near Deoghar and finds 19–25-year-olds making AI videos and running YouTube channels to support their families. A comedy with a little social commentary, made for a talent contest.",
    },
  },
  about: {
    title: "The story so far",
    lead: "I'm Mayank, an electronics engineer from BIT Mesra. I grew up in a village near Deoghar in Jharkhand. Since then I've run operations for a restaurant whose sales nearly tripled, built an AI platform for farmers, automated growth systems at Vedantu, and now build AI tools for BIM engineers at Pinnacle Infotech. After hours I make Hinglish reels that show people how to build with AI. I also play guitar, write music, and travel whenever I can.",
    chapters: [
      {
        id: "village",
        board: 0,
        title: "A village near Deoghar",
        period: "Until 2022",
        body: [
          "I grew up in a village near Deoghar, Jharkhand, and went to St. Francis School, Deoghar, then Lord Buddha Public School.",
          "In 2015 I led my school's group at the National Children's Science Congress and reached the national round at Chandigarh University as a “Child Scientist”. The next year I ranked 1st at my school's Physics Exhibition.",
          "JEE 2022 put me in the 96th percentile and earned me a Jharkhand State Government scholarship, and I joined BIT Mesra for Electrical & Electronics Engineering.",
        ],
      },
      {
        id: "shop-floor",
        board: 1,
        title: "Learning business on the shop floor",
        period: "2022 – 2025",
        ref: "biryani-in-cage-web",
        body: [
          "Through college I ran operations and analytics at Biryani In Cage, a biryani restaurant in Deoghar. Its sales grew from ₹8L to ₹22L over two years.",
          "Later I built the restaurant's web app.",
        ],
      },
      {
        id: "farmers",
        title: "Building for farmers",
        period: "2025",
        ref: "kisan-saathi",
        body: [
          "I built Kisan Saathi, an AI platform that helps farmers in Jharkhand diagnose crop disease from a leaf photo, check mandi prices and sell their produce, in Hindi or English.",
          "It reached 800+ users, was demoed to senior IAS officers and Government of Jharkhand officials, and earned the highest score of my 8th semester at BIT Mesra.",
          "It also taught me what it takes to scale, and when to stop. The code stays open source.",
        ],
      },
      {
        id: "growth",
        title: "Product and growth at scale",
        period: "2026",
        ref: "growth-engines",
        body: [
          "At Vedantu I built a referral automation that unlocked ₹1 Crore+ in business potential in a single month, and a WhatsApp nudge engine that reached 20,000+ on-ground users and brought in ₹50 lakhs+ in 50 days.",
          "Every week I ran root-cause analyses across learning centres, sorting each leak into a tech problem or an ops problem.",
        ],
      },
      {
        id: "bim",
        title: "Into BIM R&D",
        period: "Jul 2026 –",
        ref: "bim-automation-suite",
        body: [
          "Now I'm an Executive Engineer, Product & R&D (BIM) at Pinnacle Infotech. I build AI and pyRevit tools that take repetitive work off BIM engineers in Revit.",
          "The sheet and Revit automation saves 40–50 man-hours a week for a 20-person engineering team.",
        ],
      },
      {
        id: "teaching",
        title: "Teaching India to build",
        period: "Nov 2026 –",
        ref: "knowai",
        body: [
          "After hours I make KnowAi, Hinglish reels that teach people in smaller towns to build websites, apps and automations with AI. It crossed 100K+ views in its first 5 days.",
          "I'm also building U-Cut, a free, open-source Mac app that turns plain English into a finished reel.",
        ],
      },
      {
        id: "through-line",
        board: 2,
        title: "The through-line",
        body: ["I keep turning “this needs a team” into “this needs a script”, and then I show others how to do the same."],
      },
    ],
    beyond: [
      { title: "Music", body: "I play guitar and write my own music." },
      { title: "Football", body: "A lifelong football fan, which is why the football channel exists." },
      { title: "Travel", body: "I travel whenever I can." },
    ],
    wallLead: "The certificates behind two of the badges, framed.",
  },
  now: { lead: "What I'm working on right now." },
  contact: {
    title: "Start a conversation",
    lead: "Got an idea worth building? Say hi. I'm always up for a good problem, a collaboration or a conversation about AI, BIM or making things.",
    labels: [
      { id: "hello", name: "Say hi", description: "Just saying hi" },
      { id: "collaborate", name: "Collaborate", description: "Let's work on something together" },
      { id: "build", name: "Build something together", description: "Got an idea worth building" },
      { id: "question", name: "A question", description: "Ask me about AI, automation or BIM" },
    ],
    sent: "Thanks for writing. I read every message myself and reply by email.",
    fallback: "Email it to me instead. Your message is still here, ready to copy.",
  },
};
