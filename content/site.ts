import type { Profile } from "./schema.ts";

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
  avatar: {
    src: "/avatar-600.webp",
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
} as const satisfies Profile;

// Draft copy: the first deck. Plan 2 may rewrite it.
export const copy = {
  heroA: {
    title: "Mayank Narayan",
    body: profile.bio,
    tagline: "Reincarnating imaginations.",
  },
  heroB: {
    title: 'I turn "this needs a team" into "this needs a script."',
    body: "R&D in BIM by day. Side projects, open-source tools and Hinglish build-with-AI reels the rest of the time. From Deoghar, Jharkhand.",
  },
  heroC: {
    labels: ["Build", "Automate", "Create"],
    title: "Build. Automate. Create.",
    body: "Mayank Narayan: electronics engineer, builder, storyteller.",
  },
  contactCta: {
    title: "Got an idea worth building?",
    body: "Say hi. I'm always up for a good problem, a collaboration or a conversation about AI, BIM or making things.",
  },
  signoff: { word: "Mayank", line: "Reincarnating imaginations" },
} as const;
