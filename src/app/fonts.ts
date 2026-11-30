// The three families (riz-v2-notes §1): Archivo variable for text, Unbounded 900 for display, Kalam 400 for his
// hand. Latin only is preloaded; Archivo's latin-ext face (for ₹) is declared with its unicode-range and loads only
// on a page that uses it. "Mayank" in the sign-off is SVG outlines, and code uses the system mono stack.
import { Archivo, Kalam, Unbounded } from "next/font/google";

export const text = Archivo({
  subsets: ["latin"],
  display: "swap",
  variable: "--nf-text",
});

export const display = Unbounded({
  weight: "900",
  subsets: ["latin"],
  display: "swap",
  variable: "--nf-display",
});

export const hand = Kalam({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--nf-hand",
  fallback: ["system-ui", "sans-serif"], // never a script face
});
