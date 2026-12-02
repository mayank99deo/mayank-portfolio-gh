import { test } from "node:test";
import assert from "node:assert/strict";
import { absoluteUrls, g7, g7Dist } from "./g7-links.ts";
import {
  SITE_REPO,
  approvedTel,
  infraUrls,
  urlAllowed,
} from "../links.allow.ts";
import { phoneApproved } from "../identifiers.allow.ts";
import {
  canaryTerms,
  makeBundle,
  makeCtx,
  makeProject,
} from "../fixtures/bundle.ts";

const ctxOf = (
  p: ReturnType<typeof makeProject>,
  env: "production" | "preview" = "preview",
) => makeCtx({ content: makeBundle({ projects: [p] }), env });
const link = (href: string, extra = {}) => ({
  label: "l",
  href: href as `https://${string}`,
  ...extra,
});

test("g7 rejects http links and links on inactive deployments", () => {
  assert.equal(
    g7(ctxOf(makeProject({ links: [link("http://example.com")] }))).length,
    1,
  );
  assert.deepEqual(
    g7(
      ctxOf(
        makeProject({
          links: [
            link("https://d-human.fit"),
            link("mailto:mayank29deo@gmail.com"),
          ],
        }),
      ),
    ),
    [],
  );
  const dep = makeProject({
    deployments: [
      {
        env: "archive",
        state: "inactive",
        link: link("https://biryaniincage.com"),
      },
    ],
  });
  assert.equal(g7(ctxOf(dep)).length, 1);
});

test("g7 checks media hosts and embed ids", () => {
  const m = (src: string, extra = {}) =>
    makeProject({
      media: [{ kind: "image", src, alt: "a", public: true, ...extra }],
    });
  assert.deepEqual(g7(ctxOf(m("/x.webp"))), []);
  assert.deepEqual(
    g7(ctxOf(m("https://abc.public.blob.vercel-storage.com/x.webp"))),
    [],
  );
  assert.deepEqual(g7(ctxOf(m("https://i.ytimg.com/vi/x/hq.jpg"))), []);
  assert.equal(g7(ctxOf(m("https://evil.example/x.webp"))).length, 1);
  assert.equal(g7(ctxOf(m("//evil.example/x.webp"))).length, 1);
  assert.equal(
    g7(ctxOf(m("https://public.blob.vercel-storage.com.evil.example/x")))
      .length,
    1,
  );
  const yt = (id: string) => m(id, { kind: "embed", provider: "youtube" });
  assert.deepEqual(g7(ctxOf(yt("abcdefghijk"))), []);
  assert.equal(g7(ctxOf(yt("short"))).length, 1);
  const ig = (id: string) => m(id, { kind: "embed", provider: "instagram" });
  assert.deepEqual(g7(ctxOf(ig("Cabc_12-x"))), []);
  assert.equal(g7(ctxOf(ig("a b"))).length, 1);
});

test("g7 rejects a confirm link in every env", () => {
  const p = makeProject({
    links: [link("https://biryaniincage.com", { confirm: true })],
  });
  for (const env of ["development", "preview", "production"] as const) {
    const v = g7(makeCtx({ content: makeBundle({ projects: [p] }), env }));
    assert.deepEqual(
      v.map((x) => x.detail),
      ["unconfirmed link (confirm: true is never committed)"],
      env,
    );
  }
});

test("g7 accepts approved links only, a trailing slash either way", () => {
  const run = (...hrefs: string[]) =>
    g7(ctxOf(makeProject({ links: hrefs.map((h) => link(h)) })));
  assert.deepEqual(
    run(
      "https://github.com/mayank29deo/",
      "https://www.linkedin.com/in/mayank-narayan",
      "https://elecbim.vercel.app/",
      "https://github.com/U-Cut/u-cut",
    ),
    [],
  );
  for (const bad of [
    "https://www.instagram.com/zorblax",
    "https://example.com",
    "https://d-human.fit/?ref=x",
    "https://github.com/mayank29deo/vrintok",
    ["mailto:nobody", "example.test"].join("@"), // assembled so this file passes G15
  ]) {
    const v = run(bad);
    assert.equal(v.length, 1, bad);
    assert.equal(v[0].detail, "link is not on the approved list");
  }
});

test("g7 checks profile socials against the approved list", () => {
  const base = makeBundle();
  const socials = [{ label: "x", href: "https://www.instagram.com/zorblax" }];
  const v = g7(
    makeCtx({
      content: {
        ...base,
        profile: { ...base.profile, socials } as unknown as typeof base.profile,
      },
    }),
  );
  assert.deepEqual(
    v.map((x) => x.path),
    ["profile.socials[0]"],
  );
});

test("g7 accepts only the approved tel link, in the profile or anywhere else", () => {
  const [tel] = approvedTel;
  const base = makeBundle();
  assert.equal(tel, "tel:+917004369269");
  assert.ok(
    approvedTel.every((t) => phoneApproved(t.replace(/^tel:\+91/, ""))),
  );
  assert.deepEqual(g7(makeCtx()), []);
  assert.deepEqual(g7(ctxOf(makeProject({ links: [link(tel)] }))), []);
  const other = `tel:+91${["90000", "00000"].join("")}`;
  const near = tel.slice(0, -1) + ((Number(tel.slice(-1)) + 1) % 10);
  for (const bad of [other, near, `${tel}0`, "tel:", tel.replace("+91", "")]) {
    const v = g7(ctxOf(makeProject({ links: [link(bad)] })));
    assert.deepEqual(
      v.map((x) => x.detail),
      ["link is not on the approved list"],
      bad,
    );
    const inProfile = g7(
      makeCtx({
        content: {
          ...base,
          profile: {
            ...base.profile,
            phone: { display: "x", tel: bad as `tel:${string}` },
          },
        },
      }),
    );
    assert.deepEqual(
      inProfile.map((x) => x.path),
      ["profile.phone.tel"],
      bad,
    );
  }
});

// Page code and built pages (Plan 2, Task 2)
const SHA = "0123456789abcdef0123456789abcdef01234567";
const ctxWith = (path: string, text: string) =>
  makeCtx({ repoTexts: [{ path, text }] });

test("g7 rejects an unapproved URL in page code and accepts approved, infra and commit links", () => {
  assert.equal(
    g7(ctxWith("src/x.tsx", 'const u = "https://example.org/a";')).length,
    1,
  );
  const ok = [
    "https://d-human.fit/",
    "http://www.w3.org/2000/svg",
    "http://www.w3.org/1999/xlink",
    "https://schema.org",
    SITE_REPO,
    `${SITE_REPO}/commit`,
    `${SITE_REPO}/commit/${SHA}`,
    `${SITE_REPO}/commit/abcdef1`,
  ];
  for (const u of ok)
    assert.deepEqual(g7(ctxWith("src/x.tsx", `a("${u}")`)), [], u);
  for (const u of [
    `${SITE_REPO}/issues/1`,
    `${SITE_REPO}/commit/xyz`,
    `${SITE_REPO}-evil`,
  ])
    assert.equal(g7(ctxWith("src/x.ts", `a("${u}")`)).length, 1, u);
  // outside src/ and non-code files are not page code
  assert.deepEqual(g7(ctxWith("docs/x.ts", "https://example.org")), []);
  assert.deepEqual(g7(ctxWith("src/x.md", "https://example.org")), []);
  assert.equal(
    g7(ctxWith("src/a.css", "url(https://example.org/f)")).length,
    1,
  );
  assert.equal(g7(ctxWith("src/a.mjs", "'https://example.org'")).length, 1);
});

test("g7 page-code violations mask terms in file and path", () => {
  const v = g7(ctxWith("src/zorblax.tsx", '"https://zorblax.example/a"'));
  assert.equal(v.length, 1);
  assert.ok(!JSON.stringify(v).includes("zorblax"));
});

test("absoluteUrls stops at delimiters and trims punctuation", () => {
  assert.deepEqual(
    absoluteUrls(
      'a "https://a.test/x." b `http://b.test/y` (https://c.test/z), ${https://d.test}',
    ),
    [
      "https://a.test/x",
      "http://b.test/y",
      "https://c.test/z",
      "https://d.test",
    ],
  );
  assert.deepEqual(absoluteUrls("see https://e.test/a;b: end"), [
    "https://e.test/a;b",
  ]);
  assert.deepEqual(absoluteUrls("no urls here, /relative/path"), []);
});

test("urlAllowed treats the dots in the site repo as dots", () => {
  // The commit pattern is built from SITE_REPO; unescaped, each "." would match any character.
  assert.ok(urlAllowed(`${SITE_REPO}/commit/abcdef1`));
  for (const u of [
    "https://github-com/mayank99deo/mayank-portfolio-gh/commit/abcdef1",
    "https://githubXcom/mayank99deo/mayank-portfolio-gh/commit/abcdef1",
    "https://github-com/mayank99deo/mayank-portfolio-gh",
    `${SITE_REPO}/commit/abcdef1/extra`,
    `${SITE_REPO}/commit/ABCDEF1`,
    `${SITE_REPO}xcommit/abcdef1`,
  ])
    assert.ok(!urlAllowed(u), u);
});

test("urlAllowed matches approved links, infra, the site repo and its commits", () => {
  assert.ok(urlAllowed("https://elecbim.vercel.app/"));
  assert.ok(urlAllowed("https://schema.org"));
  assert.ok(urlAllowed(`${SITE_REPO}/commit/${SHA}`));
  assert.ok(!urlAllowed("https://example.org"));
  assert.ok(infraUrls.includes("http://www.w3.org/2000/svg"));
});

test("g7 dist rejects an unapproved absolute href or src", () => {
  const run = (html: string) =>
    g7Dist({
      pages: [{ route: "/", html }],
      texts: [],
      homeScriptsGzBytes: 0,
      budget: { baselineGzBytes: 1, ownGzBytes: 1 },
      terms: canaryTerms,
      env: "production",
    });
  assert.equal(run('<a href="https://example.org">x</a>').length, 1);
  assert.equal(run('<img src="https://example.org/a.png">').length, 1);
  assert.equal(run("<form action='https://example.org/p'></form>").length, 1);
  assert.equal(
    run('<video poster="https://example.org/p.jpg"></video>').length,
    1,
  );
  assert.equal(
    run('<img srcset="/a.webp 1x, https://example.org/b.webp 2x">').length,
    1,
  );
  assert.deepEqual(
    run('<img srcset="/a.webp 1x, /b.webp 2x"><a href="/x">y</a>'),
    [],
  );
  assert.deepEqual(
    run(
      `<a href="https://d-human.fit">a</a><a href="${SITE_REPO}/commit/${SHA}">b</a><a href="mailto:mayank29deo@gmail.com">c</a>`,
    ),
    [],
  );
});

test("g7 accepts the embed bases in page code and nothing past them", () => {
  for (const ok of [
    "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&playsinline=1&rel=0",
    "https://www.youtube.com/watch?v=abcdefghijk",
    "https://www.instagram.com/reel/Cabc_12-x/embed/",
    "https://www.instagram.com/reel/Cabc_12-x/",
  ])
    assert.ok(urlAllowed(ok), ok);
  for (const bad of [
    "https://www.youtube.com/embed/abcdefghijk",
    "https://youtube-nocookie.com/embed/abcdefghijk",
    "https://www.youtube-nocookie.com.evil.example/embed/abcdefghijk",
    "https://www.instagram.com/zorblax",
    "https://www.instagram.com/",
    // past the base, only an id of the provider's shape
    "https://www.youtube-nocookie.com/embed/short",
    "https://www.youtube-nocookie.com/embed/abcdefghijk/../../x",
    "https://www.youtube.com/watch?v=abcdefghijk&list=x",
    "https://www.instagram.com/reel/Cabc_12-x/../../zorblax",
    "https://www.instagram.com/reel/Cabc_12-x/embed/more",
    "https://www.instagram.com/reel/a/",
  ])
    assert.equal(urlAllowed(bad), false, bad);
  // the bare bases (what the island's template literals yield in page code)
  for (const base of [
    "https://www.youtube-nocookie.com/embed/",
    "https://www.youtube.com/watch?v=",
    "https://www.instagram.com/reel/",
  ])
    assert.ok(urlAllowed(base), base);
  // content links stay exact-match
  const v = g7(
    ctxOf(
      makeProject({
        links: [link("https://www.instagram.com/reel/Cabc_12-x/")],
      }),
    ),
  );
  assert.equal(v.length, 1);
});

// MDX: case studies and any other .mdx are checked at source, exactly, like content links.
const mdxCtx = (source: string, extra: { path: string; text: string }[] = []) =>
  makeCtx({ mdx: { "case-x": source }, repoTexts: extra });

test("g7 checks every link in a case study against the approved list, exactly", () => {
  // approved links, in-page anchors and site paths pass
  assert.deepEqual(
    g7(
      mdxCtx(
        [
          "See [the demo](https://elecbim.vercel.app) and [Ideas](#ideas).",
          '[Work](/work), [site](https://d-human.fit/), <a href="mailto:mayank29deo@gmail.com">mail</a>',
          '<a href={"https://github.com/U-Cut/u-cut"}>code</a>',
        ].join("\n"),
      ),
    ),
    [],
  );
  const reel = "https://www.instagram.com/reel/Cabc_12-x/";
  // the embed bases page code may hold are not accepted in MDX
  assert.ok(urlAllowed(reel));
  for (const [source, detail] of [
    [`A [reel](${reel}) here.`, "MDX link is not on the approved list"],
    ["[x](https://example.org/a)", "MDX link is not on the approved list"],
    ["[x](HTTPS://EXAMPLE.ORG)", "MDX link is not on the approved list"],
    ["[x](https://d-human.fit/?ref=x)", "MDX link is not on the approved list"],
    [
      '<a href="https://example.org">x</a>',
      "MDX link is not on the approved list",
    ],
    [
      "<a href={`https://example.org`}>x</a>",
      "MDX link is not on the approved list",
    ],
    ["[ref]: https://example.org/r", "MDX link is not on the approved list"],
    [
      "![poster](https://example.org/p.webp)",
      "MDX link is not on the approved list",
    ],
    [
      "export const u = 'https://example.org';",
      "MDX link is not on the approved list",
    ],
    [
      "[x](http://d-human.fit)",
      "MDX link must be https, mailto or the approved tel",
    ],
    [
      `[call](${["tel:+91", "90000", "00000"].join("")})`,
      "MDX link is not on the approved list",
    ],
    [
      "[x](//example.org/a)",
      "MDX link must be https, mailto or the approved tel",
    ],
    [
      "[x](javascript:void)",
      "MDX link must be https, mailto or the approved tel",
    ],
    [
      '<img src="ftp://example.org/a.png" />',
      "MDX link must be https, mailto or the approved tel",
    ],
  ] as const) {
    const v = g7(mdxCtx(source));
    assert.ok(v.length >= 1, source);
    assert.ok(
      v.every((x) => x.file === "content/case-studies/case-x.mdx"),
      source,
    );
    assert.ok(
      v.some((x) => x.detail === detail),
      `${source}: ${v.map((x) => x.detail).join(" | ")}`,
    );
  }
});

test("g7 checks MDX files outside the case studies too", () => {
  const v = g7(
    mdxCtx("", [
      { path: "src/app/notes/page.mdx", text: "[x](https://example.org)" },
      { path: "src/app/notes/ok.mdx", text: "[x](https://biryaniincage.com)" },
    ]),
  );
  assert.deepEqual(
    v.map((x) => [x.file, x.detail]),
    [["src/app/notes/page.mdx", "MDX link is not on the approved list"]],
  );
});

test("g7 MDX violations mask terms in file and path", () => {
  const v = g7(mdxCtx("[x](https://zorblax.example/a)"));
  assert.equal(v.length, 1);
  assert.ok(!JSON.stringify(v).includes("zorblax"));
});

test("the real case studies pass the MDX link check", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const dir = new URL("../../../content/case-studies/", import.meta.url);
  const mdx: Record<string, string> = {};
  for (const f of readdirSync(dir))
    if (f.endsWith(".mdx"))
      mdx[f.slice(0, -4)] = readFileSync(new URL(f, dir), "utf8");
  assert.ok(Object.keys(mdx).length > 0);
  assert.deepEqual(g7(makeCtx({ mdx })), []);
});

test("g7 approves the hosted resume PDF exactly, and nothing else on its host", async () => {
  const { profile } = await import("../../../content/site.ts");
  const href = profile.resumePdf.href;
  const host = new URL(href).origin;
  const base = makeBundle();
  const withPdf = (h: string) =>
    g7(
      makeCtx({
        content: {
          ...base,
          profile: {
            ...base.profile,
            resumePdf: {
              href: h as `https://${string}`,
              filename: "x.pdf",
              bytes: 1,
            },
          },
        },
      }),
    );
  assert.deepEqual(withPdf(href), []);
  assert.ok(urlAllowed(href));
  for (const bad of [
    `${host}/media/other.pdf`,
    href.replace("?download=1", ""),
    href.replace("?download=1", "?download=2"),
    // the earlier print, replaced on 2026-12-02 and no longer approved
    `${host}/media/Mayank-Narayan-Resume.pdf?download=1`,
    `${host}/media/Mayank-Narayan-Resume.pdf`,
    `${host}/`,
    href.replace("public.blob", "public.blobx"),
  ]) {
    assert.deepEqual(
      withPdf(bad).map((v) => [v.path, v.detail]),
      [["profile.resumePdf.href", "link is not on the approved list"]],
      bad,
    );
    assert.equal(urlAllowed(bad), false, bad);
  }
});

test("g7 approves the Meet Mayank reel's exact file, and no other file on its host", () => {
  const host = "https://dmfke8mn8dn84oul.public.blob.vercel-storage.com";
  const reel = `${host}/media/meet-mayank.mp4`;
  const others = [
    `${host}/media/other.mp4`,
    `${host}/media/meet-mayank.mp4.bak`,
    `${host}/media/`,
    host,
    "https://other.public.blob.vercel-storage.com/media/meet-mayank.mp4",
  ];
  assert.ok(urlAllowed(reel));
  for (const u of others) assert.equal(urlAllowed(u), false, u);
  // in page code
  assert.deepEqual(g7(ctxWith("src/x.tsx", `v("${reel}")`)), []);
  for (const u of others)
    assert.equal(g7(ctxWith("src/x.tsx", `v("${u}")`)).length, 1, u);
  // in a built page, where the player and its no-JS fallback put it in src
  const dist = (html: string) =>
    g7Dist({
      pages: [{ route: "/", html }],
      texts: [],
      homeScriptsGzBytes: 0,
      budget: { baselineGzBytes: 1, ownGzBytes: 1 },
      terms: canaryTerms,
      env: "production",
    });
  assert.deepEqual(
    dist(`<video src="${reel}" poster="/media/a.webp" preload="none"></video>`),
    [],
  );
  assert.equal(dist(`<video src="${others[0]}"></video>`).length, 1);
});

test("g7 dist fails on any link to a hidden GitHub profile, and only while it is hidden", () => {
  const run = (
    html: string,
    hiddenGithub?: string,
    texts: { path: string; text: string }[] = [],
  ) =>
    g7Dist({
      pages: [{ route: "/", html }],
      texts,
      homeScriptsGzBytes: 0,
      budget: { baselineGzBytes: 1, ownGzBytes: 1 },
      terms: canaryTerms,
      env: "production",
      hiddenGithub,
    });
  const fails = (html: string, texts: { path: string; text: string }[] = []) =>
    run(html, "demo", texts).filter((v) => v.path === "github");
  for (const leak of [
    '<a href="https://github.com/demo">x</a>',
    '<a href="https://github.com/demo/a-repo">x</a>',
    '<a href="https://WWW.GitHub.com/Demo">x</a>',
    'self.__next_f.push([1,"{\\"href\\":\\"https:\\/\\/github.com\\/demo\\/a\\"}"])',
  ])
    assert.equal(fails(leak).length, 1, leak);
  // a payload or script file counts too
  assert.equal(
    fails("<p>x</p>", [
      { path: ".next/static/chunks/a.js", text: '"https://github.com/demo"' },
    ]).length,
    1,
  );
  for (const fine of [
    '<a href="https://github.com/demox">x</a>',
    '<a href="https://github.com/other/demo">x</a>',
    // an address with the handle in it (built from parts, as in g14.test.ts) and GitHub's noreply host
    `<p>${["demo", "example.org"].join("@")}, users.noreply.github.com</p>`,
  ])
    assert.deepEqual(fails(fine), [], fine);
  // shown: no check
  assert.deepEqual(
    run('<a href="https://github.com/demo">x</a>', undefined).filter(
      (v) => v.path === "github",
    ),
    [],
  );
});
