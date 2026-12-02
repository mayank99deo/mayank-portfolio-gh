import type { Achievement } from "./schema.ts";

export const achievements: Achievement[] = [
  {
    id: "top-scorer",
    title: "Highest scorer, 8th semester",
    detail: "Top score of the semester at BIT Mesra, for Kisan Saathi.",
    badge: "High Yield",
    fact: "bit-top",
  },
  {
    id: "ias-demo",
    title: "Kisan Saathi demo praised by officials",
    detail:
      "Senior IAS officers and Government of Jharkhand officials praised the demo.",
    badge: "Officially Impressed",
  },
  {
    id: "jee-scholarship",
    title: "Jharkhand State Government scholarship",
    detail: "Earned through the JEE result that led to BIT Mesra.",
    badge: "Ticket to Mesra",
    fact: "jee",
    when: "2022",
  },
  {
    id: "coding",
    title: "Coding problems solved",
    detail: "On LeetCode and GeeksforGeeks.",
    badge: "Big-O Energy",
    fact: "code",
  },
  {
    id: "robocon",
    title: "DD Robocon 2024",
    detail: "Co-led BIT Mesra's football-shooting mechanism.",
    badge: "Bend It Like a Bot",
    when: "2024",
  },
  {
    id: "knowai-launch",
    title: "KnowAi launch",
    detail: "Views within days of launching the channel.",
    badge: "Liftoff",
    fact: "knowai",
    when: "2026-11",
  },
  {
    id: "ncsc-2015",
    title: "National Children's Science Congress, 2015",
    detail:
      "From the Deoghar district round, through the Jharkhand state round, to the national round at Chandigarh University, where the panel of evaluators highly appreciated the presentation.",
    badge: "Child Scientist",
    when: "2015-12",
    certificates: [
      {
        src: "/certificates/ncsc-2015-district.webp",
        width: 1600,
        height: 1275,
        alt: "Certificate of Appreciation from Science For Society, Deoghar, for taking part as group leader in the district round of the National Children's Science Congress 2015 (24 November 2015)",
        caption: "Deoghar district round, 24 Nov 2015",
      },
      {
        src: "/certificates/ncsc-2015-state.webp",
        width: 1600,
        height: 1081,
        alt: "Certificate for participating in the Jharkhand State Level, 23rd National Children's Science Congress 2015, Giridih, with an appreciation of an outstanding presentation",
        caption: "Jharkhand state round, Giridih, 30 Nov – 1 Dec 2015",
      },
      {
        src: "/certificates/ncsc-2015-national.webp",
        width: 1600,
        height: 1085,
        alt: "Certificate of Appreciation, 23rd National Children's Science Congress 2015, Chandigarh University, for participating as a Child Scientist",
        caption: "National round, Chandigarh University, 27–31 Dec 2015",
      },
    ],
  },
  {
    id: "physics-exhibition",
    title: "Physics Exhibition, 2016–17",
    detail: "Ranked 1st at St. Francis School, Deoghar.",
    badge: "Top of the Lab",
    certificates: [
      {
        src: "/certificates/physics-exhibition-2016.webp",
        width: 1600,
        height: 1274,
        alt: "Certificate of Honour from St. Francis School, Deoghar, Physics Exhibition, ranked 1st, 2016–17",
        caption: "Physics Exhibition, St. Francis School, Deoghar, 2016–17",
      },
    ],
  },
];
