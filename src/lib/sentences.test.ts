import { test } from "node:test";
import assert from "node:assert/strict";
import { channelsSentence, headlineParts } from "./sentences.ts";
import { channels } from "../../content/creator.ts";
import { copy } from "../../content/site.ts";

test('channelsSentence joins with commas and "and"', () => {
  assert.equal(channelsSentence(["A", "B", "C"]), "I post as A, B and C.");
  assert.equal(channelsSentence(["A", "B"]), "I post as A and B.");
  assert.equal(channelsSentence(["A"]), "I post as A.");
  assert.equal(channelsSentence([]), "");
});

test("channelsSentence names every channel in /content, in order", () => {
  const names = channels.map((c) => c.name);
  const sentence = channelsSentence(names);
  assert.ok(sentence.startsWith("I post as "));
  assert.ok(sentence.endsWith(`and ${names[names.length - 1]}.`));
  let at = 0;
  for (const n of names) {
    const i = sentence.indexOf(n, at);
    assert.ok(i >= at, n);
    at = i + n.length;
  }
});

test("headlineParts marks one strike and one highlight, and keeps each quote whole", () => {
  const parts = headlineParts("We go from “a long form” to “a short note.”", "long form", "short note.");
  assert.deepEqual(parts, [
    { quote: false, runs: [{ text: "We go from " }] },
    { quote: true, runs: [{ text: "“a " }, { text: "long form", mark: "strike" }, { text: "”" }] },
    { quote: false, runs: [{ text: " to " }] },
    { quote: true, runs: [{ text: "“a " }, { text: "short note.", mark: "highlight" }, { text: "”" }] },
  ]);
});

test("headlineParts refuses a mark that is missing or appears twice", () => {
  assert.throws(() => headlineParts("one “two” three", "four", "two"), /strike/);
  assert.throws(() => headlineParts("a “b” a", "a", "b"), /strike/);
  assert.throws(() => headlineParts("a “b” c", "a", "z"), /highlight/);
});

test("the README headline in /content splits into its two quotes, every word kept", () => {
  const { title, strike, highlight } = copy.heroB;
  const parts = headlineParts(title, strike, highlight);
  const runs = parts.flatMap((p) => p.runs);
  assert.equal(runs.map((r) => r.text).join(""), title);
  assert.deepEqual(
    runs.filter((r) => r.mark).map((r) => [r.mark, r.text]),
    [
      ["strike", strike],
      ["highlight", highlight],
    ],
  );
  assert.equal(parts.filter((p) => p.quote).length, 2);
});
