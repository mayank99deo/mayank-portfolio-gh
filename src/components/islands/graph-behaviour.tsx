"use client";
// The career graph's behaviour, on the server-rendered table (#cg): no React tree per cell, only delegated listeners.
// Mount work is a handful of lookups and listeners; nothing is measured until a cell is hovered or focused.
// It owns:
//   the cells' tabindex (one tab stop, moved by the keys), and on a year switch or a track change their
//     data-l/-lb/-la/-lc, data-m, aria-label and aria-current, and the month headers' spans;
//   the shared tooltip (#cg-tip, a manual popover, aria-hidden: it repeats the focused cell's label) and the legend
//     band it lights (.on);
//   data-year on #graph and #feed, the year buttons' aria-pressed, the heading and the status line;
//   data-view="list" on #graph and the list button's label;
//   the graph scroller's scrollLeft: on phones the newest year opens with today's week one week in from the right edge
//     (the scroller is right-to-left, so without JS it opens at 31 December, which early in a year is a screen of
//     empty weeks); a past year opens at its last week.
// Keys (riz-frontend §3.1): arrows move a day or a week, Home/End go to the row's first or last day, PageUp/PageDown
// to the column's, Ctrl+Home/End to the year's first or last day. Esc hides the tooltip (unless another handler
// already used that Esc) and leaves focus where it is. The track comes from html[data-track]: a MutationObserver
// relabels the cells, so a label counts what the colour shows.
import { useEffect } from "react";
import {
  cellLabel,
  forTrack,
  graphTitle,
  monthStarts,
  yearCells,
} from "@/lib/graph";
import type { DayKey, GraphItem, GraphMilestone, TrackKey } from "@/lib/graph";

type Year = number | "earlier";
interface Props {
  items: GraphItem[];
  milestones: GraphMilestone[];
  /** The graph years, newest first, then "earlier" (built by the page from graphYears). */
  years: Year[];
  today: DayKey;
}

// which data attribute holds a cell's level under each track
const KEY = { all: "l", build: "lb", automate: "la", create: "lc" } as const;

export function GraphBehaviour({ items, milestones, years, today }: Props) {
  useEffect(() => {
    const sec = document.getElementById("graph");
    const grid = document.getElementById("cg") as HTMLTableElement | null;
    const tip = document.getElementById("cg-tip");
    if (!sec || !grid || !tip) return;
    const html = document.documentElement;
    const feed = document.getElementById("feed");
    const scroller = sec.querySelector<HTMLElement>("[data-js-cg-scroll]");
    const main = sec.querySelector<HTMLElement>("[data-js-cg-main]");
    const body = grid.tBodies[0];
    const [bold, rest] = tip.children as unknown as HTMLElement[];
    const bands = sec.querySelectorAll("[data-js-band]");
    const first = years[years.length - 2] as number;
    const track = () => (html.dataset.track ?? "all") as TrackKey;
    let year = years[0];
    let shown: HTMLElement | null = null;

    const at = (r: number, c: number) => body.rows[r]?.cells[c + 1];
    const live = (td?: HTMLElement) => (td?.hasAttribute("tabindex") ? td : null);

    /* ---------- tooltip ---------- */
    const place = () => {
      if (!shown) return;
      // measured at the origin, so the last cell's position can't narrow (and wrap) the new label
      tip.style.left = tip.style.top = "0px";
      const r = shown.getBoundingClientRect();
      const w = tip.offsetWidth;
      const h = tip.offsetHeight;
      // kept inside the graph's column, so it never covers the year buttons beside it
      const right = Math.min(html.clientWidth - 8, main?.getBoundingClientRect().right ?? Infinity);
      const left = r.left + r.width / 2 - w / 2;
      tip.style.left = `${Math.max(8, Math.min(right - w, left))}px`;
      // flush with the gap above the cell, so the pointer can move onto the tip without crossing another day
      tip.style.top = `${r.top - h - 3 < 8 ? r.bottom + 3 : r.top - h - 3}px`;
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || !shown) return;
      e.preventDefault();
      hide();
    };
    const hide = () => {
      if (!shown) return;
      shown = null;
      tip.hidePopover?.();
      for (const b of bands) b.classList.remove("on");
      removeEventListener("scroll", place, true);
      document.removeEventListener("keydown", onEsc);
    };
    const show = (td: HTMLElement) => {
      const label = td.getAttribute("aria-label") ?? "";
      const cut = label.indexOf(". ") + 1;
      bold.textContent = label.slice(0, cut);
      rest.textContent = label.slice(cut);
      const level = td.dataset[KEY[track()]];
      bands.forEach((b, n) => b.classList.toggle("on", String(n) === level));
      if (!shown) {
        tip.showPopover?.(); // no popover support: no tooltip; the labels and the list still carry it
        addEventListener("scroll", place, { capture: true, passive: true });
        document.addEventListener("keydown", onEsc);
      }
      shown = td;
      place();
    };
    const cellOf = (t: EventTarget | null) =>
      (t as Element | null)?.closest?.<HTMLElement>("td[tabindex]") ?? null;
    const onOver = (e: Event) => {
      const td = cellOf(e.target);
      if (td) show(td);
    };
    // whichever cell takes focus (keys, a click, a tap) becomes the one tab stop
    const onFocus = (e: FocusEvent) => {
      const td = cellOf(e.target);
      if (!td) return;
      const was = grid.querySelector<HTMLElement>('td[tabindex="0"]');
      if (was && was !== td) was.tabIndex = -1;
      td.tabIndex = 0;
      show(td);
    };
    const onLeave = (e: MouseEvent) => {
      const to = e.relatedTarget as Node | null;
      if (!grid.contains(to) && !tip.contains(to)) hide();
    };
    const onBlur = (e: FocusEvent) => {
      if (!grid.contains(e.relatedTarget as Node | null)) hide();
    };

    /* ---------- keys ---------- */
    const scan = (r: number, c: number, dr: number, dc: number) => {
      for (let y = r + dr, x = c + dc; y >= 0 && y < 7 && x >= 0 && x < 54; y += dr, x += dc) {
        const td = live(at(y, x));
        if (td) return td;
      }
      return null;
    };
    const end = (dir: 1 | -1) => {
      for (let i = dir > 0 ? 0 : 377; i >= 0 && i < 378; i += dir) {
        const td = live(at(i % 7, Math.floor(i / 7)));
        if (td) return td;
      }
      return null;
    };
    const onKey = (e: KeyboardEvent) => {
      const td = cellOf(e.target);
      if (!td) return;
      const r = (td.parentElement as HTMLTableRowElement).sectionRowIndex;
      const c = (td as HTMLTableCellElement).cellIndex - 1;
      const ctrl = e.ctrlKey || e.metaKey;
      const to = {
        ArrowRight: () => scan(r, c, 0, 1),
        ArrowLeft: () => scan(r, c, 0, -1),
        ArrowDown: () => scan(r, c, 1, 0),
        ArrowUp: () => scan(r, c, -1, 0),
        Home: () => (ctrl ? end(1) : scan(r, -1, 0, 1)),
        End: () => (ctrl ? end(-1) : scan(r, 54, 0, -1)),
        PageUp: () => scan(-1, c, 1, 0),
        PageDown: () => scan(7, c, -1, 0),
      }[e.key];
      if (!to) return;
      e.preventDefault();
      to()?.focus();
    };

    /* ---------- year and track ---------- */
    // Rewrites the cells for the shown year; `reset` moves the tab stop to today (or the year's last day).
    const paint = (reset: boolean) => {
      if (year === "earlier") return;
      const all = yearCells(year, items, milestones, today);
      const [ti, tm] = forTrack(items, milestones, track());
      const said = ti === items ? all : yearCells(year, ti, tm, today);
      let stop: HTMLElement | undefined;
      all.forEach((c, i) => {
        const td = at(c.row, c.col);
        if (!td) return;
        const d = td.dataset;
        if (!c.day) {
          for (const k of ["l", "lb", "la", "lc", "m"]) delete d[k];
          for (const a of ["aria-label", "aria-current", "tabindex"]) td.removeAttribute(a);
          return;
        }
        d.l = String(c.levels.all);
        d.lb = String(c.levels.build);
        d.la = String(c.levels.automate);
        d.lc = String(c.levels.create);
        if (c.milestone)
          d.m = milestones
            .filter((m) => m.day === c.day)
            .flatMap((m) => m.tracks)
            .join(" ");
        else delete d.m;
        td.setAttribute("aria-label", cellLabel(said[i]));
        if (c.today) td.setAttribute("aria-current", "date");
        else td.removeAttribute("aria-current");
        if (reset || !td.hasAttribute("tabindex")) td.tabIndex = -1;
        if (reset) stop = td; // days run in order and none comes after today, so the last is today or 31 Dec
      });
      if (stop) stop.tabIndex = 0;
      const starts = monthStarts(year);
      const heads = grid.tHead?.rows[0].cells;
      starts.forEach((s, m) => {
        const th = heads?.[m + 1];
        const span = (starts[m + 1] ?? 54) - s;
        if (th) {
          th.colSpan = span;
          th.style.gridColumn = `span ${span}`;
        }
      });
    };

    // One batch of reads, then one write; scrolling inside the scroller shifts no layout.
    const reveal = () => {
      if (!scroller) return;
      const td = year === years[0] ? grid.querySelector<HTMLElement>('td[aria-current="date"]') : null;
      if (!td) {
        scroller.scrollLeft = 0; // the rtl start: the year's last week
        return;
      }
      const box = scroller.getBoundingClientRect();
      const r = td.getBoundingClientRect();
      scroller.scrollLeft += r.right + 2 * r.width - box.right; // the browser clamps it to the scroll range
    };

    const status = sec.querySelector("[data-js-cg-status]");
    const title = sec.querySelector("[data-js-cg-title]");
    const choose = (y: Year) => {
      if (y === year) return;
      hide();
      year = y;
      sec.dataset.year = String(y);
      if (feed) feed.dataset.year = String(y);
      for (const b of sec.querySelectorAll<HTMLElement>("[data-js-year]"))
        b.setAttribute("aria-pressed", String(b.dataset.jsYear === String(y)));
      const words = graphTitle(y, first);
      if (title) title.textContent = words;
      if (status) status.textContent = words;
      if (y === "earlier") return;
      paint(true);
      reveal();
      for (const a of grid.getAnimations()) a.play(); // the weeks unroll again (none under reduced motion)
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      const yb = t.closest<HTMLElement>("[data-js-year]");
      if (yb) {
        const v = yb.dataset.jsYear ?? "";
        return choose(v === "earlier" ? v : Number(v));
      }
      const lb = t.closest<HTMLElement>("[data-js-cg-list]");
      if (!lb) return;
      hide();
      const list = sec.dataset.view !== "list";
      if (list) sec.dataset.view = "list";
      else delete sec.dataset.view;
      lb.textContent = list ? "View as graph" : "View as list";
    };

    const relabel = () => {
      hide();
      paint(false);
    };
    const mo = new MutationObserver(relabel);
    mo.observe(html, { attributes: true, attributeFilter: ["data-track"] });
    // When the page is idle: bring today's week into the phone scroller, and on a shared ?track= link (whose colours
    // were right from the first paint) relabel the cells. Reads come before writes.
    const settle = () => {
      if (scroller && !scroller.scrollLeft) reveal(); // unless the visitor has scrolled it already
      if (track() !== "all") paint(false);
    };
    const idle = (
      "requestIdleCallback" in window
        ? requestIdleCallback(settle, { timeout: 1500 })
        : setTimeout(settle, 200)
    ) as number;

    grid.addEventListener("mouseover", onOver);
    grid.addEventListener("focusin", onFocus);
    grid.addEventListener("mouseleave", onLeave);
    tip.addEventListener("mouseleave", onLeave);
    grid.addEventListener("focusout", onBlur);
    grid.addEventListener("keydown", onKey);
    sec.addEventListener("click", onClick);
    return () => {
      hide();
      mo.disconnect();
      (window.cancelIdleCallback ?? clearTimeout)(idle);
      grid.removeEventListener("mouseover", onOver);
      grid.removeEventListener("focusin", onFocus);
      grid.removeEventListener("mouseleave", onLeave);
      tip.removeEventListener("mouseleave", onLeave);
      grid.removeEventListener("focusout", onBlur);
      grid.removeEventListener("keydown", onKey);
      sec.removeEventListener("click", onClick);
    };
  }, [items, milestones, years, today]);
  return null;
}
