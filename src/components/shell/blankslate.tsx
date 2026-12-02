// The empty state: an icon, one line, and a sentence of why.
import type { ReactNode } from "react";
import { Octicon } from "./icons";
import type { OcticonName } from "./icons";

export function Blankslate({
  icon,
  title,
  children,
}: {
  icon: OcticonName;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="blank">
      <Octicon name={icon} className="ico blank-ico" />
      <h2>{title}</h2>
      {children ? <p>{children}</p> : null}
    </div>
  );
}
