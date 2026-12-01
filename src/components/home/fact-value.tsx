// A fact's value as printed. "₹8L → ₹22L": the arrow is drawn (neither text face has the glyph) and read as " to ".
import { Fragment } from "react";
import { ArrowIcon } from "@/components/shell/icons";

export function FactValue({ value }: { value: string }) {
  return value.split(/\s*→\s*/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 ? (
        <>
          <ArrowIcon />
          <span className="vh"> to </span>
        </>
      ) : null}
      {part}
    </Fragment>
  ));
}
