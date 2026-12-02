// The resume's Preview: one sheet of paper on the desk, and the page that prints. Built from the same model as the
// plain resume.md, so the two never disagree.
import type { ResumeModel } from "@/lib/resume";

export function ResumeDoc({ m }: { m: ResumeModel }) {
  const h = m.header;
  return (
    <article className="sheet rd" aria-labelledby="rd-name">
      <header className="rd-head">
        <h2 id="rd-name">{h.name}</h2>
        <p className="rd-headline">{h.headline}</p>
        <ul className="rd-contact">
          <li>{h.location}</li>
          <li>
            <a href={h.email.href}>{h.email.text}</a>
          </li>
          <li>
            <a href={h.phone.tel}>{h.phone.display}</a>
          </li>
          {h.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} aria-label={`${l.label}: ${l.text}`}>
                {l.text}
              </a>
            </li>
          ))}
        </ul>
      </header>

      <section aria-labelledby="rd-exp">
        <h3 id="rd-exp">Experience</h3>
        {m.experience.map((e) => (
          <div key={e.id} className="rd-item">
            <div className="rd-row">
              <h4>
                {e.role} <span className="rd-org">· {e.org}</span>
              </h4>
              <span className="rd-when">{e.periodLabel}</span>
            </div>
            <ul>
              {e.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            {e.outcomes.length ? (
              <ul className="rd-facts">
                {e.outcomes.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </section>

      <section aria-labelledby="rd-work">
        <h3 id="rd-work">Selected work</h3>
        <ul className="rd-work">
          {m.work.map((w) => (
            <li key={w.slug}>
              <a href={w.href}>{w.title}</a>
              {w.chip ? (
                <span className="rd-chip"> ({w.chip})</span>
              ) : null}: {w.summary}
            </li>
          ))}
        </ul>
      </section>

      <div className="rd-cols">
        <section aria-labelledby="rd-edu">
          <h3 id="rd-edu">Education</h3>
          {m.education.map((e) => (
            <p key={e.programme} className="rd-edu">
              <b>{e.programme}</b>
              <br />
              {[e.institution, e.period, e.score].filter(Boolean).join(" · ")}
            </p>
          ))}
        </section>
        <section aria-labelledby="rd-skills">
          <h3 id="rd-skills">Skills</h3>
          <dl className="rd-skills">
            {m.skills.map((g) => (
              <div key={g.name}>
                <dt>{g.name}</dt>
                <dd>{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section aria-labelledby="rd-ach">
        <h3 id="rd-ach">Achievements</h3>
        <ul className="rd-ach">
          {m.achievements.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
