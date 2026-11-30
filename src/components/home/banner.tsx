// The first-visit banner (Alph §3; design v3 §7): a dashed slip under the header with two ghost buttons. "Show me
// around" starts the notes tour at note 1; "I'll explore" puts it away. Either way it stays away on later visits: the
// tour island stores the choice and the head script hides the banner before first paint (html[data-banner="off"]).
// It needs JS to do anything, so without JS it never shows.
import { copy } from "@content/site";

export function Banner() {
  const b = copy.banner;
  return (
    <div className="wrap">
      <div className="banner">
        <p>
          <strong>{b.lead}</strong> {b.body}
        </p>
        <button className="btn yes" type="button" data-js-banner="yes">
          {b.yes}
        </button>
        <button className="btn" type="button" data-js-banner="no">
          {b.no}
        </button>
      </div>
    </div>
  );
}
