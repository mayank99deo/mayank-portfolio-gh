// Every achievement: its badge name, title, detail and (when it has one) the fact value, then the certificate wall.
import type { AchievementModel } from "@/lib/about";
import { FactValue } from "@/components/home/fact-value";
import { CertWall } from "./cert-wall";

export function Achievements({ items, wallLead }: { items: AchievementModel[]; wallLead: string }) {
  const certificates = items.flatMap((a) => a.certificates ?? []);
  return (
    <section id="achievements" className="ach" aria-labelledby="achievements-h">
      <h2 id="achievements-h">Achievements</h2>
      <ul className="ach-list">
        {items.map((a) => (
          <li key={a.id}>
            <span className="ach-badge">{a.badge}</span>
            <h3>{a.title}</h3>
            <p>{a.detail}</p>
            {a.value ? (
              <b className="ach-value">
                <FactValue value={a.value} />
              </b>
            ) : null}
          </li>
        ))}
      </ul>
      <CertWall lead={wallLead} certificates={certificates} />
    </section>
  );
}
