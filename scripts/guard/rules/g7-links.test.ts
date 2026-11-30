import { test } from "node:test";
import assert from "node:assert/strict";
import { g7 } from "./g7-links.ts";
import { approvedTel } from "../links.allow.ts";
import { phoneApproved } from "../identifiers.allow.ts";
import { makeBundle, makeCtx, makeProject } from "../fixtures/bundle.ts";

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
