import { test } from "node:test";
import assert from "node:assert/strict";
import { channelsSentence } from "./sentences.ts";
import { channels } from "../../content/creator.ts";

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
