// The one inline head script. It runs before first paint and sets attributes on <html> that CSS reads, so nothing
// moves when the islands hydrate:
//   data-js        always: JS is on (CSS shows JS-only controls, hides no-JS fallbacks);
//   data-banner    "off" when the first-visit banner was dismissed (localStorage);
//   data-keys      "off" when single-key shortcuts were turned off (localStorage);
//   data-quip      0..n-1, the README one-liner for this visit, kept for the session (sessionStorage);
//   data-track     build | automate | create | analyse from ?track=, nothing for any other value;
//   data-type      work | own | open-source | built-for | creator from ?type= (the /work filter), else nothing;
//   data-signoff   "armed" when the sign-off can type itself on (IntersectionObserver, motion allowed): its letters
//                  start hidden from the first paint, so the word never shows, vanishes and then types.
// Every storage call is wrapped: blocked storage just means defaults. The output is a constant: the only input is
// the quip count, forced to a whole number, so the string can be hashed for a CSP later (Plan 5).
import { STORE } from "./keys.ts";

const TRACKS = ["build", "automate", "create", "analyse"];
const TYPES = ["work", "own", "open-source", "built-for", "creator"];

export function bootScript(quipCount: number): string {
  const n = Number.isFinite(quipCount) ? Math.max(0, Math.floor(quipCount)) : 0;
  const k = (s: string) => JSON.stringify(s);
  return [
    "(function(){try{",
    "var d=document.documentElement;",
    'd.setAttribute("data-js","");',
    "function g(s,k){try{return s().getItem(k)}catch(e){return null}}",
    "function L(){return localStorage}function S(){return sessionStorage}",
    `if(g(L,${k(STORE.banner)})==="off")d.setAttribute("data-banner","off");`,
    `if(g(L,${k(STORE.keys)})==="off")d.setAttribute("data-keys","off");`,
    `var n=${n};`,
    "if(n>0){",
    `var q=g(S,${k(STORE.quip)}),i=/^\\d+$/.test(q||"")?+q:-1;`,
    "if(i<0||i>=n){i=Math.floor(Math.random()*n);",
    `try{sessionStorage.setItem(${k(STORE.quip)},String(i))}catch(e){}}`,
    'd.setAttribute("data-quip",String(i))}',
    "try{var m=/[?&]track=([^&#]*)/.exec(location.search),t=m&&m[1];",
    `if(${JSON.stringify(TRACKS)}.indexOf(t)>=0)d.setAttribute("data-track",t)}catch(e){}`,
    "try{var y=/[?&]type=([^&#]*)/.exec(location.search),u=y&&y[1];",
    `if(${JSON.stringify(TYPES)}.indexOf(u)>=0)d.setAttribute("data-type",u)}catch(e){}`,
    'try{if(typeof IntersectionObserver=="function"&&typeof matchMedia=="function"&&',
    '!matchMedia("(prefers-reduced-motion: reduce)").matches)d.setAttribute("data-signoff","armed")}catch(e){}',
    "}catch(e){}})()",
  ].join("");
}
