import { test } from "node:test";
import assert from "node:assert/strict";
import { g8 } from "./g8-public.ts";
import { makeCtx } from "../fixtures/bundle.ts";

const files = (...f: [string, number][]) =>
  makeCtx({ publicFiles: f.map(([path, bytes]) => ({ path, bytes })) });

test("g8 rejects a 300 KB file and any video", () => {
  assert.equal(g8(files(["public/a.png", 300 * 1024])).length, 1);
  assert.equal(g8(files(["public/a.MP4", 10])).length, 1);
  assert.equal(g8(files(["public/a.mp3", 10], ["public/b.wav", 10])).length, 2);
  assert.deepEqual(g8(files(["public/a.svg", 1000])), []);
});

test("g8 rejects a public folder over 1.5 MB in total", () => {
  const many = Array.from({ length: 10 }, (_, i): [string, number] => [
    `public/${i}.png`,
    190 * 1024,
  ]);
  assert.equal(g8(files(...many)).length, 1);
});

test("g8 rejects media and PDF files anywhere in the repo", () => {
  const ctx = makeCtx({
    repoFiles: [
      "docs/resume.pdf",
      "assets/clip.MOV",
      "src/a.webm",
      "x/clip.m4a",
      "content/site.ts",
      "public/a.svg",
    ],
  });
  assert.deepEqual(
    g8(ctx).map((v) => v.file),
    ["docs/resume.pdf", "assets/clip.MOV", "src/a.webm", "x/clip.m4a"],
  );
});

test("g8 rejects every other audio, video, camera photo, design-source and archive type", () => {
  const banned = [
    "avi",
    "mkv",
    "m4v",
    "mpg",
    "mpeg",
    "wmv",
    "flv",
    "3gp",
    "3g2",
    "ogv",
    "flac",
    "aac",
    "ogg",
    "oga",
    "opus",
    "aif",
    "aiff",
    "wma",
    "amr",
    "m4b",
    "heic",
    "heif",
    "psd",
    "ai",
    "zip",
    "rar",
    "7z",
    "tar",
    "gz",
    "tgz",
  ].map((ext) => `assets/x.${ext.toUpperCase()}`);
  const allowed = [
    "src/app/favicon.ico",
    "public/a.webp",
    "docs/a.md",
    "src/a.tsx",
  ];
  const ctx = makeCtx({ repoFiles: [...banned, ...allowed] });
  assert.deepEqual(
    g8(ctx).map((v) => v.file),
    banned,
  );
});

test("g8 rejects any image over 200 KB anywhere, once", () => {
  const ctx = makeCtx({
    repoFiles: ["assets/big.png", "public/big.webp", "src/app/favicon.ico"],
    repoImages: [
      { path: "assets/big.png", bytes: 400 * 1024, data: new Uint8Array() },
      { path: "public/big.webp", bytes: 201 * 1024, data: new Uint8Array() },
      { path: "src/app/favicon.ico", bytes: 15 * 1024, data: new Uint8Array() },
    ],
    publicFiles: [
      { path: "public/big.webp", bytes: 201 * 1024 },
    ],
  });
  assert.deepEqual(
    g8(ctx).map((v) => v.file),
    ["assets/big.png", "public/big.webp"],
  );
});
