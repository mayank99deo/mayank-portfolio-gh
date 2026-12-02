// The case studies' vocabulary (content/case-studies/*.mdx). They sit inside the README sheet, whose h2 is
// "README.md", so a case study's ## headings render one level down. Numbers only through <Fact id="…" />, which
// prints the fact's value from content/facts.ts (quieter facts sit back); <Mark> is the page's one yellow highlighter.
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import { FactValue } from "@/components/home/fact-value";
import { getFact } from "@/lib/content";
import { facts } from "@content/facts";
import type { FactId } from "@content/facts";

function Fact({ id }: { id: string }) {
  if (!Object.hasOwn(facts, id))
    throw new Error(`case study: unknown fact "${id}"`);
  const f = getFact(id as FactId);
  return (
    <b className={f.display === "subtle" ? "rd-fact quiet" : "rd-fact"}>
      <FactValue value={f.value} />
    </b>
  );
}

function Mark({ children }: { children: ReactNode }) {
  return <mark className="hl">{children}</mark>;
}

const components: MDXComponents = {
  h2: (props: ComponentPropsWithoutRef<"h2">) => (
    <h3 className="rd-h" {...props} />
  ),
  h3: (props: ComponentPropsWithoutRef<"h3">) => (
    <h4 className="rd-h4" {...props} />
  ),
  p: (props: ComponentPropsWithoutRef<"p">) => (
    <p className="rd-p" {...props} />
  ),
  ul: (props: ComponentPropsWithoutRef<"ul">) => (
    <ul className="rd-ul" {...props} />
  ),
  Fact,
  Mark,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
