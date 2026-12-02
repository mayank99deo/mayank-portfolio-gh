// The aside: Pages (section links the spy marks), Education and Stack.
import type { AboutPage } from "@/lib/about";

export function AboutSide({
  chapters,
  education,
  skills,
}: Pick<AboutPage, "chapters" | "education" | "skills">) {
  return (
    <aside className="about-side" aria-label="About this page">
      <nav aria-label="Pages" data-js-spy>
        <h2>Pages</h2>
        <ul>
          {chapters.map((c) => (
            <li key={c.id}>
              <a href={`#${c.id}`}>{c.title}</a>
            </li>
          ))}
          <li>
            <a href="#achievements">Achievements</a>
          </li>
          <li>
            <a href="#beyond">Beyond work</a>
          </li>
        </ul>
      </nav>
      <section aria-labelledby="edu-h">
        <h2 id="edu-h">Education</h2>
        {education.map((e) => (
          <p key={e.programme} className="edu">
            <b>{e.programme}</b>
            {e.institution}, {e.years}
            {e.score ? <span>{e.score}</span> : null}
          </p>
        ))}
      </section>
      <section aria-labelledby="stack-h">
        <h2 id="stack-h">Stack</h2>
        {skills.map((g) => (
          <div key={g.name} className="stack-group">
            <h3>{g.name}</h3>
            <ul className="topics">
              {g.items.map((i) => (
                <li key={i} className="topic">
                  {i}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </aside>
  );
}
