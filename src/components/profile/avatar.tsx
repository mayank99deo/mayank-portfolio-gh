// His sticker on the wall disc, head breaking out of the circle, tilted -4 degrees (sidebar.css). The shared .sticker
// geometry and the lime live in avatar.css. It is the largest image above the fold, so it loads first: a plain <img>
// with two pre-sized files (300 and 600 px wide), no loader, no lazy flag.
import { profile } from "@content/site";

const SIZES = "(max-width: 768px) 124px, 296px";

export function Avatar() {
  const { small, src, alt } = profile.avatar;
  return (
    <div className="sticker avatar">
      <div className="disc" />
      <img
        src={small}
        srcSet={`${small} 300w, ${src} 600w`}
        sizes={SIZES}
        width={332}
        height={332}
        fetchPriority="high"
        decoding="async"
        alt={alt}
      />
    </div>
  );
}
