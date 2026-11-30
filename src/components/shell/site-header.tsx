// GitHub's top bar: the mark home, search (the palette, Task 13), the notes toggle, Say hi and his face.
// The search and notes buttons are behaviour hooks only here; the islands that own them wire them up (the tour
// island keeps the notes count, shown only while the notes are on).
import { profile } from "@content/site";
import { tour } from "@content/tour";
import { pageFor } from "@/lib/routes";
import { readLabel } from "@/lib/tour-state";
import { Mark } from "./mark";
import { Octicon } from "./icons";

export function SiteHeader() {
  return (
    <header className="hdr">
      <a className="skip btn btn-paper" href="#main">
        Skip to content
      </a>
      <div className="wrap">
        <a className="mark" href="/" aria-label="Mayank, home">
          <Mark />
          <span aria-hidden="true">{profile.slug}</span>
        </a>
        <button
          className="search"
          type="button"
          data-js-palette
          aria-label="Search my work"
          aria-keyshortcuts="/ Control+K Meta+K"
        >
          <Octicon name="search" />
          <span>Search my work</span>
          <kbd>/</kbd>
        </button>
        <button
          className="btn notes-toggle"
          type="button"
          data-js-notes
          aria-pressed="false"
        >
          Notes{" "}
          <span className="notes-count" data-js-notes-count>
            {readLabel({ on: false, open: [], read: [] }, tour.length)}
          </span>
        </button>
        {/* Never hidden: the tour island writes an opened note here so screen readers hear it. */}
        <span className="vh" role="status" data-js-notes-status />
        <a className="btn say-hi" href={pageFor("contact").path}>
          {pageFor("contact").label}
        </a>
        <span className="face" aria-hidden="true">
          <img
            src={profile.avatar.face}
            alt=""
            width={32}
            height={32}
            decoding="async"
          />
        </span>
      </div>
    </header>
  );
}
