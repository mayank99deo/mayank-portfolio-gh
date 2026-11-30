// His sticker on its wall disc, head breaking out of the circle. Size and tilt come from the page's CSS (--a).
// Lazy: the 404 is sent along with every page, and an eager image there would be preloaded on Home too.
import { profile } from "@content/site";

export function Sticker() {
  return (
    <span className="sticker">
      <span className="disc" />
      <img
        src={profile.avatar.small}
        alt=""
        width={300}
        height={300}
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}
