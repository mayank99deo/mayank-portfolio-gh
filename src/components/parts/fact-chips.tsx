// Facts as small chips: the value as printed, then what it counts. Quieter facts (display "subtle") sit back.
import { FactValue } from "@/components/home/fact-value";
import { getFact } from "@/lib/content";
import type { FactId } from "../../../content/facts";

export function FactChips({ ids }: { ids: FactId[] }) {
  if (!ids.length) return null;
  return (
    <ul className="fchips">
      {ids.map((id) => {
        const f = getFact(id);
        return (
          <li key={id} className={f.display === "subtle" ? "fchip quiet" : "fchip"}>
            <b>
              <FactValue value={f.value} />
            </b>{" "}
            <span>{f.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
