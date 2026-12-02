// Embed and watch URLs for a reel. Pure. The id shapes match guard rule G7, so a bad id throws here as it fails there.
export type Provider = "youtube" | "instagram";

const ID: Record<Provider, RegExp> = {
  youtube: /^[\w-]{11}$/,
  instagram: /^[\w-]{5,40}$/,
};

function checked(provider: Provider, id: string): string {
  if (!ID[provider]?.test(id)) throw new Error(`embed: bad ${provider} id`);
  return id;
}

/** The player URL: YouTube's privacy host, or Instagram's own embed page. */
export function embedSrc(provider: Provider, id: string): string {
  checked(provider, id);
  return provider === "youtube"
    ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`
    : `https://www.instagram.com/reel/${id}/embed/`;
}

/** The reel on its own site. */
export function watchHref(provider: Provider, id: string): string {
  checked(provider, id);
  return provider === "youtube"
    ? `https://www.youtube.com/watch?v=${id}`
    : `https://www.instagram.com/reel/${id}/`;
}
