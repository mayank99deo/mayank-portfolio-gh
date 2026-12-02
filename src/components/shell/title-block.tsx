// The corner of every drawing sheet he issues (design v3 §6.4, after ISO 7200): what this page is, who drew it, its
// sheet number, the revision it was built from and the build date. All real: the SHA links to the commit.
import { profile } from "@content/site";
import { buildInfo } from "@/lib/build-info";
import { sheetFor } from "@/lib/sheets";
import type { Sheet, SheetKey } from "@/lib/sheets";

export function TitleBlock({
  sheet,
  info,
}: {
  sheet: SheetKey | Sheet;
  info: ReturnType<typeof buildInfo>;
}) {
  const { title, no } = typeof sheet === "string" ? sheetFor(sheet) : sheet;
  const sha = <code>{info.shortSha}</code>;
  return (
    <dl className="tblock" aria-label="About this page">
      <div className="tb-title">
        <dt>Title</dt>
        <dd>{title}</dd>
      </div>
      <div>
        <dt>Drawn by</dt>
        <dd>{profile.name}</dd>
      </div>
      <div>
        <dt>Sheet no.</dt>
        <dd>{no}</dd>
      </div>
      <div>
        <dt>Revision</dt>
        <dd>{info.commitUrl ? <a href={info.commitUrl}>{sha}</a> : sha}</dd>
      </div>
      <div>
        <dt>Date</dt>
        <dd>{info.date}</dd>
      </div>
    </dl>
  );
}
