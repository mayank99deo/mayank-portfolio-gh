// Every page renders its own footer, because only the page knows its sheet: the row (mark, copyright, nav), the
// title block, then the "Mayank" sign-off band.
import { profile } from "@content/site";
import { buildInfo } from "@/lib/build-info";
import { FOOTER_NAV, pageFor } from "@/lib/routes";
import type { Sheet, SheetKey } from "@/lib/sheets";
import { Mark } from "./mark";
import { Signoff } from "./signoff";
import { TitleBlock } from "./title-block";

export function SiteFooter({ sheet }: { sheet: SheetKey | Sheet }) {
  const info = buildInfo(process.env, new Date());
  return (
    <footer className="site-foot">
      <div className="foot">
        <div className="wrap">
          <div className="foot-row">
            <a className="mark" href="/" aria-label="Mayank, home">
              <Mark size={22} />
            </a>
            <span>
              © {info.year} {profile.name}
            </span>
            <nav aria-label="Footer">
              {FOOTER_NAV.map((key) => (
                <a key={key} href={pageFor(key).path}>
                  {pageFor(key).label}
                </a>
              ))}
            </nav>
          </div>
          <TitleBlock sheet={sheet} info={info} />
        </div>
      </div>
      <Signoff />
    </footer>
  );
}
