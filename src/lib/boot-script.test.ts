import { test } from "node:test";
import assert from "node:assert/strict";
import { bootScript } from "./boot-script.ts";
import { STORE } from "./keys.ts";

type Attrs = Record<string, string>;

/** A storage double over a plain map; `broken` makes every call throw, as Safari private mode and blocked site data do. */
function storage(map: Map<string, string> = new Map(), broken = false) {
  const fail = () => {
    throw new Error("SecurityError: storage is blocked");
  };
  return {
    getItem: (k: string) => (broken ? fail() : (map.get(k) ?? null)),
    setItem: (k: string, v: string) => (broken ? fail() : map.set(k, v)),
    removeItem: (k: string) => (broken ? fail() : map.delete(k)),
  };
}

/** A matchMedia double: `reduce` answers the reduced-motion query. */
const media = (reduce: boolean) => (q: string) => ({
  matches: reduce && q.includes("prefers-reduced-motion: reduce"),
});
function Observer() {}

/** Runs the script the way the browser does, with the globals it reads passed in. */
function run(
  opts: {
    quips?: number;
    search?: string;
    local?: ReturnType<typeof storage>;
    session?: ReturnType<typeof storage>;
    matchMedia?: unknown;
    IntersectionObserver?: unknown;
  } = {},
): Attrs {
  const attrs: Attrs = {};
  const document = {
    documentElement: {
      setAttribute: (k: string, v: string) => {
        attrs[k] = v;
      },
    },
  };
  const location = { search: opts.search ?? "" };
  const src = bootScript(opts.quips ?? 5);
  new Function(
    "document",
    "location",
    "localStorage",
    "sessionStorage",
    "matchMedia",
    "IntersectionObserver",
    src,
  )(
    document,
    location,
    opts.local ?? storage(),
    opts.session ?? storage(),
    opts.matchMedia,
    opts.IntersectionObserver,
  );
  return attrs;
}

test("boot script survives storage that throws", () => {
  const broken = storage(new Map(), true);
  let attrs: Attrs = {};
  assert.doesNotThrow(() => {
    attrs = run({ local: broken, session: broken, search: "?track=build" });
  });
  assert.equal(attrs["data-js"], "");
  const q = Number(attrs["data-quip"]);
  assert.ok(
    Number.isInteger(q) && q >= 0 && q < 5,
    `quip ${attrs["data-quip"]}`,
  );
  assert.equal(attrs["data-track"], "build");
  assert.equal(attrs["data-banner"], undefined);
});

test("boot script survives storage that throws on access itself", () => {
  const throwing = new Proxy(
    {},
    {
      get() {
        throw new Error("SecurityError: the operation is insecure");
      },
    },
  ) as ReturnType<typeof storage>;
  assert.doesNotThrow(() => run({ local: throwing, session: throwing }));
});

test("boot script honours a dismissed banner, keys off and a valid track only", () => {
  const local = storage(
    new Map([
      [STORE.banner, "off"],
      [STORE.keys, "off"],
    ]),
  );
  const on = run({ local, search: "?track=automate" });
  assert.equal(on["data-banner"], "off");
  assert.equal(on["data-keys"], "off");
  assert.equal(on["data-track"], "automate");

  const fresh = run({ search: "?track=zzz" });
  assert.equal(fresh["data-banner"], undefined);
  assert.equal(fresh["data-keys"], undefined);
  assert.equal(fresh["data-track"], undefined);
  assert.equal(run({ search: "?x=1&track=create" })["data-track"], "create");
  assert.equal(run({ search: "?track=all" })["data-track"], undefined);
  assert.equal(run({ search: "?track=Build" })["data-track"], undefined);
});

test("boot script keeps one quip per session", () => {
  const session = new Map<string, string>();
  const first = run({ session: storage(session) })["data-quip"];
  assert.equal(session.get(STORE.quip), first);
  for (let i = 0; i < 20; i++)
    assert.equal(run({ session: storage(session) })["data-quip"], first);

  // A stored index that no longer fits the list is replaced, not trusted.
  const stale = new Map([[STORE.quip, "9"]]);
  const q = Number(run({ quips: 3, session: storage(stale) })["data-quip"]);
  assert.ok(q >= 0 && q < 3);
  assert.equal(stale.get(STORE.quip), String(q));
  assert.equal(run({ quips: 0 })["data-quip"], undefined);
});

test("boot script picks every quip over many sessions", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 400; i++) seen.add(run({ quips: 5 })["data-quip"]);
  assert.deepEqual([...seen].sort(), ["0", "1", "2", "3", "4"]);
});

test("boot script arms the sign-off before first paint only when it can also play it", () => {
  const can = { matchMedia: media(false), IntersectionObserver: Observer };
  assert.equal(run(can)["data-signoff"], "armed");
  // Reduced motion: the word stays at full strength, never hidden.
  assert.equal(
    run({ ...can, matchMedia: media(true) })["data-signoff"],
    undefined,
  );
  // No observer to play it, or no matchMedia to ask: never hidden.
  assert.equal(
    run({ ...can, IntersectionObserver: undefined })["data-signoff"],
    undefined,
  );
  assert.equal(
    run({ ...can, matchMedia: undefined })["data-signoff"],
    undefined,
  );
  // A matchMedia that throws leaves it unarmed and the rest of the script intact.
  const attrs = run({
    ...can,
    search: "?track=create",
    matchMedia: () => {
      throw new Error("boom");
    },
  });
  assert.equal(attrs["data-signoff"], undefined);
  assert.equal(attrs["data-track"], "create");
  assert.equal(attrs["data-js"], "");
});

test("boot script is a constant string with only the quip count in it", () => {
  assert.equal(bootScript(5), bootScript(5));
  assert.ok(bootScript(5).includes("5"));
  // Junk counts never reach the script as anything but a whole number.
  for (const n of [Number.NaN, -3, 2.7, Infinity])
    assert.doesNotThrow(() => new Function(bootScript(n)), String(n));
  assert.equal(bootScript(-3), bootScript(0));
  assert.equal(bootScript(2.7), bootScript(2));
  assert.ok(!/<\/script/i.test(bootScript(5)));
});

test("boot script takes any of the four tracks and a known type only", () => {
  assert.equal(run({ search: "?track=analyse" })["data-track"], "analyse");
  assert.equal(run({ search: "?type=own" })["data-type"], "own");
  assert.equal(
    run({ search: "?track=build&type=built-for" })["data-type"],
    "built-for",
  );
  assert.equal(run({ search: "?type=zzz" })["data-type"], undefined);
  assert.equal(run({ search: "?type=Own" })["data-type"], undefined);
  assert.equal(run({})["data-type"], undefined);
});
