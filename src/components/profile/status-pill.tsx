// "Product Engineer · R&D (BIM)" over Pinnacle Infotech, with an amber LED. Not a link: it says where he works, it
// does not lead anywhere.
import { profile } from "@content/site";

export function StatusPill() {
  return (
    <p className="status">
      <i aria-hidden="true" />
      <span className="s-text">
        <span className="s-label">{profile.status.label}</span>
        <b className="s-org">{profile.status.org}</b>
      </span>
    </p>
  );
}
