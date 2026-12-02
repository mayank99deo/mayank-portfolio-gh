// #film: a release-style card. No media, no date, no status: none are stated.
import { pages } from "@content/pages";
import { Octicon } from "@/components/shell/icons";

export function Film() {
  const { title, logline } = pages.creator.film;
  return (
    <section id="film" className="cr-sec" aria-labelledby="film-h">
      <h2 id="film-h" className="sec-h">
        Film
      </h2>
      <article className="film-card">
        <Octicon name="tag" className="ico film-ico" />
        <div>
          <h3>{title}</h3>
          <p>{logline}</p>
        </div>
      </article>
    </section>
  );
}
