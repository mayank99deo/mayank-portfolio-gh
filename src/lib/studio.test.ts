import { test } from "node:test";
import assert from "node:assert/strict";
import { studioPage } from "./studio.ts";
import { pipelineLayout } from "./pipeline.ts";
import { reelCards } from "./home.ts";

test("the studio page lists every channel once, KnowAi with its chip and Digital Mayank as the wall tile", () => {
  const { channels } = studioPage();
  const slugs = channels.map((c) => c.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.equal(channels.length, 5);
  assert.equal(channels.find((c) => c.slug === "knowai")?.chip, "knowai");
  assert.deepEqual(
    channels.filter((c) => c.chip).map((c) => c.slug),
    ["knowai"],
  );
  assert.deepEqual(
    channels.filter((c) => c.dm).map((c) => c.slug),
    ["digital-mayank"],
  );
  // every Home reel link lands on a channel here
  for (const c of reelCards()) assert.ok(slugs.includes(c.slug), c.slug);
});

test("the make-a-reel workflow lays out with voice and animate side by side", () => {
  const { workflow, project } = studioPage();
  assert.equal(project.slug, "studio");
  assert.equal(workflow.file, "make-a-reel.yml");
  const l = pipelineLayout(workflow.jobs);
  const at = (id: string) => l.nodes.find((n) => n.id === id);
  assert.equal(at("voice")?.col, at("animate")?.col);
  assert.notEqual(at("voice")?.row, at("animate")?.row);
  assert.ok((at("render")?.col ?? 0) > (at("voice")?.col ?? 99));
});
