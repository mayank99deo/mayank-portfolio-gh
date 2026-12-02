"use client";
// The reel wall: one facade button per reel and one native <dialog>. Nothing from YouTube or Instagram loads before a
// click: the click puts the iframe in, closing takes it out again. Close takes focus; Esc and the backdrop close.
import { useEffect, useRef, useState } from "react";
import { embedSrc, watchHref } from "@/lib/embed";

type Reel = {
  id: string;
  title: string;
  channel: string;
  provider: "youtube" | "instagram";
  embedId: string;
  poster?: string;
  aspect: "9:16" | "16:9";
  alt: string;
};

const SITE = { youtube: "YouTube", instagram: "Instagram" } as const;

export function ReelWall({ reels }: { reels: Reel[] }) {
  const [open, setOpen] = useState<Reel | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d || !open) return;
    if (!d.open) d.showModal();
    close.current?.focus();
  }, [open]);

  const shut = () => {
    dialog.current?.close();
    setOpen(null);
    opener.current?.focus();
  };

  return (
    <>
      <ul className="wall">
        {reels.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              className="facade"
              data-aspect={r.aspect}
              onClick={(e) => {
                opener.current = e.currentTarget;
                setOpen(r);
              }}
            >
              {r.poster ? (
                <img
                  src={r.poster}
                  alt={r.alt}
                  width={176}
                  height={220}
                  loading="lazy"
                  decoding="async"
                />
              ) : null}
              <span className="facade-name">
                <span className="vh">
                  Play reel: {r.title}, loads {SITE[r.provider]}
                </span>
                <span aria-hidden="true">{r.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        className="reel-dialog"
        aria-label={open ? open.title : "Reel"}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === dialog.current) shut();
        }}
      >
        {open ? (
          <div className="reel-box">
            <div className="reel-bar">
              <span>{open.title}</span>
              <button ref={close} type="button" onClick={shut}>
                Close
              </button>
            </div>
            <div className="reel-frame" data-aspect={open.aspect}>
              <iframe
                src={embedSrc(open.provider, open.embedId)}
                title={open.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <a
              className="reel-watch"
              href={watchHref(open.provider, open.embedId)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Watch on {SITE[open.provider]}
            </a>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
