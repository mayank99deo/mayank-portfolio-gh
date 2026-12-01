// "Write to me" (design v3 §7, unchanged from v2; spec §5.10): his face on the wall, then a plate with a ruled
// textarea and the paper button. A GET form to /contact whose textarea has no name, so nothing typed ever reaches a
// URL. With JS the page island keeps the text as a draft for this visit and goes to /contact, where the form picks it
// up; without JS the button still goes there.
import { copy } from "@content/site";
import { pageFor } from "@/lib/routes";
import { Face } from "@/components/profile/face";

export function Composer() {
  const { title, body, placeholder, button } = copy.composer;
  return (
    <section id="write" className="composer" aria-labelledby="write-h" data-js-stop="composer">
      <Face />
      <form
        className="letter"
        action={pageFor("contact").path}
        method="get"
        data-js-composer
      >
        <h2 id="write-h" className="sec-h">
          {title}
        </h2>
        <p>{body}</p>
        <label className="vh" htmlFor="write-msg">
          Your message
        </label>
        <textarea id="write-msg" className="ruled" placeholder={placeholder} />
        <div className="row">
          <button className="btn btn-paper" type="submit">
            {button}
          </button>
        </div>
      </form>
    </section>
  );
}
