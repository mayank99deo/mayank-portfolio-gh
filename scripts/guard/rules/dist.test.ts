import { test } from "node:test";
import assert from "node:assert/strict";
import { g2Dist } from "./g2-everywhere.ts";
import { g7Dist } from "./g7-links.ts";
import { g9 } from "./g9-todo.ts";
import { g10 } from "./g10-jsonld.ts";
import { g11 } from "./g11-budget.ts";
import { canaryTerms } from "../fixtures/bundle.ts";
import { publicEverywhere } from "../terms.public.ts";
import { approvedPhones } from "../identifiers.allow.ts";
import type { DistContext } from "../types.ts";

function distCtx(over: Partial<DistContext> = {}): DistContext {
  return {
    pages: [],
    texts: [],
    homeScriptsGzBytes: 0,
    budget: { baselineGzBytes: 1000, ownGzBytes: 500 },
    terms: canaryTerms,
    env: "production",
    ...over,
  };
}

const page = (html: string) => [{ route: "/", html }];

test("g9 fails on visible TODO in production and warns in preview", () => {
  const pages = page("<html><body><p>TODO write this</p></body></html>");
  const prod = g9(distCtx({ pages, env: "production" }));
  assert.equal(prod.length, 1);
  assert.equal(prod[0].level, "fail");
  const prev = g9(distCtx({ pages, env: "preview" }));
  assert.equal(prev.length, 1);
  assert.equal(prev[0].level, "warn");
});

test("g9 catches CONFIRM and ignores TODO inside script, style and comments", () => {
  const ok = page(
    '<body><script>var a="TODO"</script><style>.TODO{}</style><!-- TODO --><p>fine</p></body>',
  );
  assert.deepEqual(g9(distCtx({ pages: ok })), []);
  const bad = page("<body><p>CONFIRM this</p></body>");
  assert.equal(g9(distCtx({ pages: bad })).length, 1);
});

test("g9 matches whole words only", () => {
  for (const t of ["CONFIRMED", "TODOS", "todo", "Confirm", "RETODO"])
    assert.deepEqual(g9(distCtx({ pages: page(`<p>${t}</p>`) })), [], t);
  const v = g9(distCtx({ pages: page("<p>fix TODO now</p>"), env: "preview" }));
  assert.equal(v.length, 1);
  assert.equal(v[0].level, "warn");
  assert.equal(g9(distCtx({ pages: page("<p>CONFIRM.</p>") })).length, 1);
});

const ld = (obj: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;

test("g10 rejects a Person with telephone", () => {
  const pages = page(
    ld({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "A",
      telephone: "1",
    }),
  );
  const v = g10(distCtx({ pages }));
  assert.equal(v.length, 1);
  assert.equal(v[0].rule, "G10");
});

test("g10 accepts an allowed Person and ignores other types", () => {
  const good = ld({
    "@context": "https://schema.org",
    "@type": "Person",
    name: "A",
    url: "https://x.test",
    sameAs: [],
  });
  const other = ld({
    "@type": "WebSite",
    name: "A",
    url: "https://x.test",
    inLanguage: "en",
  });
  assert.deepEqual(g10(distCtx({ pages: page(good + other) })), []);
});

test("g10 checks a Person at any depth and allows no telephone anywhere", () => {
  const [digits] = approvedPhones;
  const cases = [
    {
      "@type": "WebSite",
      author: { "@type": "Person", name: "A", email: "x" },
    },
    { "@type": "WebSite", telephone: "1" },
    {
      "@graph": [{ "@type": "Organization", contactPoint: { telephone: "1" } }],
    },
    { "@type": "Person", name: "A", sameAs: [`tel:+91${digits}`] },
    {
      "@type": "WebSite",
      description: `Call ${digits.slice(0, 5)} ${digits.slice(5)}`,
    },
  ];
  for (const c of cases) {
    const v = g10(distCtx({ pages: page(ld(c)) }));
    assert.equal(v.length, 1, JSON.stringify(Object.keys(c)));
    assert.ok(!JSON.stringify(v).includes(digits.slice(5)));
  }
});

test("g11 warns over budget and passes within it", () => {
  const over = g11(distCtx({ homeScriptsGzBytes: 1501 }));
  assert.equal(over.length, 1);
  assert.equal(over[0]?.level, "warn");
  assert.deepEqual(g11(distCtx({ homeScriptsGzBytes: 1500 })), []);
});

test("g7 dist rejects an eager iframe and an http href", () => {
  const v = g7Dist(
    distCtx({
      pages: page(
        '<a href="http://x.test">x</a><iframe src="https://y.test"></iframe>',
      ),
    }),
  );
  // each element also carries an unapproved absolute URL
  assert.equal(v.length, 4);
  assert.deepEqual(
    g7Dist(distCtx({ pages: page('<a href="https://d-human.fit">x</a>') })),
    [],
  );
});

test("g2 dist flags a public phrase in a chunk, masks a private term", () => {
  const v = g2Dist(
    distCtx({
      texts: [
        {
          path: ".next/static/chunks/a.js",
          text: `x="please ${publicEverywhere[0]}"`,
        },
        { path: ".next/static/chunks/b.js", text: 'y="vrintok"' },
        { path: ".next/static/chunks/c.js", text: "clean" },
      ],
    }),
  );
  assert.equal(v.length, 2);
  assert.ok(v.every((x) => !JSON.stringify(x).includes("vrintok")));
});
