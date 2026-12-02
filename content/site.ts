import type { Copy, Profile } from "./schema.ts";

export const profile = {
  name: "Mayank Narayan",
  slug: "mayank",
  headline: "Electronics engineer from BIT Mesra",
  bio: "Electronics engineer from BIT Mesra. I build AI products, automate the slow parts of engineering, and make reels that teach India to build.",
  tagline: "Reincarnating imaginations",
  location: "Bangalore, India",
  hometown: "Deoghar, Jharkhand",
  email: "mayank29deo@gmail.com",
  phone: { display: "+91 70043 69269", tel: "tel:+917004369269" },
  status: { label: "Product Engineer · R&D (BIM)", org: "Pinnacle Infotech" },
  avatar: {
    src: "/avatar-600.webp",
    small: "/avatar-300.webp",
    face: "/face-64.webp",
    alt: "Digital Mayank: my own sticker-style self-portrait",
  },
  socials: [
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/mayank-narayan/",
      kind: "social",
    },
    { label: "GitHub", href: "https://github.com/mayank29deo", kind: "social" },
  ],
  githubPrimary: "mayank29deo",
  // Mayank's decision (2026-12-02): launch with his GitHub links hidden until he has cleaned up his public repos, then
  // flip this to true. Off, no link to his GitHub profile or its repos renders anywhere; the links stay in content.
  showGithub: false,
  // Re-printed from /resume without the GitHub link (2026-12-02). A new name, because the old file is cached for a year.
  resumePdf: {
    href: "https://dmfke8mn8dn84oul.public.blob.vercel-storage.com/media/Mayank-Narayan-Resume-2026-12.pdf?download=1",
    filename: "Mayank-Narayan-Resume-2026-12.pdf",
    bytes: 254316,
  },
} as const satisfies Profile;

export const copy: Copy = {
  heroA: { title: "Mayank Narayan", body: profile.bio },
  heroB: {
    title: "I turn “this needs a team” into “this needs a script.”",
    strike: "a team",
    highlight: "a script.",
    body: "Product engineer at Pinnacle Infotech, building AI tools for BIM. I find the job someone still does by hand, sit next to them until I get it, and ship the thing that does it for them. Then I count the hours they get back.",
    from: "From Deoghar, Jharkhand.",
    quips: [
      "If it happens twice, it's a script. Three times, it's a product.",
      "Ships > slides.",
      "Favourite metric: hours handed back.",
      "I read the complaints before the roadmap.",
      "Talks to engineers in Revit and to users in Hinglish.",
    ],
  },
  heroC: { labels: ["Build", "Automate", "Create"] },
  start: {
    label: "start with these three",
    links: [
      { label: "Kisan Saathi", href: "/work/kisan-saathi" },
      { label: "BIM automation", href: "/work/bim-automation-suite" },
      { label: "my resume", href: "/resume" },
    ],
  },
  // The "Meet Mayank" reel, right after the README (Mayank, 2026-12-02). The file lives on his public Blob store; its
  // exact URL is on the approved list, and nothing downloads before a visitor presses play.
  meetReel: {
    src: "https://dmfke8mn8dn84oul.public.blob.vercel-storage.com/media/meet-mayank.mp4",
    poster: "/media/meet-mayank-poster.webp",
    width: 720,
    height: 1280,
    durationS: 47,
    title: "Meet me in 47 seconds",
    caption: "Everything I've built so far, counted out loud in one reel.",
    covers: [
      "Product work at Vedantu and Pinnacle Infotech",
      "Kisan Saathi, D-Human and a fitness app",
      "Web apps for Biryani In Cage and Kailash Bhojnalaya",
      "U-Cut, and a trading bot that's just for me (not financial advice)",
      "Two channels, and the digital me",
      "Then a few trips: Manali, Darjeeling, Gangtok",
    ],
    note: "Sound comes on when you press play. The captions are part of the video.",
    description:
      "A vertical reel with captions on screen. My sticker self-portrait asks, “Guess how many things I've built?”, then I count them out loud: product work at Vedantu and Pinnacle Infotech, Kisan Saathi, D-Human, a fitness app, web apps for Biryani In Cage and Kailash Bhojnalaya, U-Cut, a trading bot that's just for me (not financial advice), two channels and the digital me. It ends on clips from trips to Manali, Darjeeling and Gangtok, and on my name.",
  },
  banner: {
    lead: "This page is laid out like a GitHub profile.",
    body: "Never used GitHub? Turn on my notes and I'll show you around.",
    yes: "Show me around",
    no: "I'll explore",
  },
  numbers: [
    {
      fact: "ved-referral",
      text: "in business potential unlocked in a single month, from the referral automation I built at Vedantu.",
      href: "/work/growth-engines",
      link: "Growth engines",
    },
    {
      fact: "ved-nudge",
      text: "brought in within 50 days by the WhatsApp nudge engine I built at Vedantu.",
      href: "/work/growth-engines",
      link: "Growth engines",
    },
    {
      fact: "ved-users",
      text: "on-ground users reached by the WhatsApp nudges I automated at Vedantu.",
      href: "/work/growth-engines",
      link: "Growth engines",
    },
    {
      fact: "ks-users",
      text: "people used Kisan Saathi, the farming platform I built.",
      href: "/work/kisan-saathi",
      link: "Kisan Saathi",
    },
    {
      fact: "pin-hours",
      big: "40–50",
      text: "man-hours saved every week for a 20-person team, by the sheet and Revit automation I built for it.",
      href: "/work/bim-automation-suite",
      link: "BIM automation",
    },
    {
      fact: "bic-rev",
      text: "Biryani In Cage's sales over two years, while I ran operations.",
      href: "/about",
      link: "The story",
    },
    {
      fact: "knowai",
      text: "views on KnowAi in its first five days.",
      href: "/work/knowai",
      link: "KnowAi",
      quiet: true,
    },
  ],
  reels: [
    { channel: "knowai", caption: "Build an app with *AI*, step by step", href: "/creator#knowai" },
    { channel: "trading-kar", caption: "Market moves, in *plain* words", href: "/creator#trading-kar" },
    { channel: "football", caption: "The goals we *still* talk about", href: "/creator#football" },
    { channel: "digital-mayank", caption: "the digital *me*", href: "/creator#digital-mayank" },
  ],
  upline: [
    { en: "Deoghar", place: "Deoghar, Jharkhand", caption: "where I'm from" },
    { en: "Mesra", place: "BIT Mesra, Ranchi", caption: "B.Tech, 2022–2026" },
    { en: "Bangalore", place: "Bangalore, India", caption: "where I am now" },
  ],
  composer: {
    title: "Write to me",
    body: "An idea, a question about AI or BIM, or just hello. I read every message myself.",
    placeholder: "Hi Mayank,",
    button: "Next: your email",
  },
  ticket: { next: "Up next, on the board" },
  signoff: { word: "Mayank" },
};
