// Beyond work: text only.
export function Beyond({ title, items }: { title: string; items: { title: string; body: string }[] }) {
  return (
    <section id="beyond" className="beyond" aria-labelledby="beyond-h">
      <h2 id="beyond-h">{title}</h2>
      <dl>
        {items.map((b) => (
          <div key={b.title}>
            <dt>{b.title}</dt>
            <dd>{b.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
