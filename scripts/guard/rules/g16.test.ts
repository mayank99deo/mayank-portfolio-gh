import { test } from "node:test";
import assert from "node:assert/strict";
import { g16, imageMetadata } from "./g16-image-meta.ts";
import { makeCtx } from "../fixtures/bundle.ts";

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const u32be = (n: number) => [
  n >>> 24,
  (n >>> 16) & 255,
  (n >>> 8) & 255,
  n & 255,
];
const u32le = (n: number) => u32be(n).reverse();

function png(...chunks: [string, number[]][]): Uint8Array {
  const out = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (const [type, body] of [
    ["IHDR", new Array(13).fill(0)] as [string, number[]],
    ...chunks,
    ["IDAT", [0, 0]] as [string, number[]],
    ["IEND", []] as [string, number[]],
  ])
    out.push(...u32be(body.length), ...ascii(type), ...body, 0, 0, 0, 0);
  return Uint8Array.from(out);
}

function webp(...chunks: [string, number[]][]): Uint8Array {
  const body: number[] = [...ascii("WEBP")];
  for (const [type, data] of [
    ["VP8L", [1, 2, 3]] as [string, number[]],
    ...chunks,
  ]) {
    body.push(...ascii(type), ...u32le(data.length), ...data);
    if (data.length % 2) body.push(0);
  }
  return Uint8Array.from([...ascii("RIFF"), ...u32le(body.length), ...body]);
}

function jpeg(...segments: [number, number[]][]): Uint8Array {
  const out = [0xff, 0xd8];
  for (const [marker, data] of segments)
    out.push(
      0xff,
      marker,
      (data.length + 2) >> 8,
      (data.length + 2) & 255,
      ...data,
    );
  out.push(0xff, 0xda, 0, 3, 0, 0xff, 0xd9);
  return Uint8Array.from(out);
}

test("g16 finds metadata in png, webp, jpeg and svg and passes clean files", () => {
  assert.deepEqual(imageMetadata("a.png", png()), []);
  assert.deepEqual(imageMetadata("a.png", png(["eXIf", [1, 2]])), ["EXIF"]);
  for (const t of ["tEXt", "iTXt", "zTXt"])
    assert.deepEqual(
      imageMetadata("a.png", png([t, [65, 0, 66]])),
      ["PNG text"],
      t,
    );

  assert.deepEqual(imageMetadata("a.webp", webp()), []);
  assert.deepEqual(imageMetadata("a.webp", webp(["EXIF", [1, 2, 3]])), [
    "EXIF",
  ]);
  assert.deepEqual(imageMetadata("a.webp", webp(["XMP ", [1, 2]])), ["XMP"]);

  assert.deepEqual(imageMetadata("a.jpg", jpeg([0xe0, ascii("JFIF\0")])), []);
  assert.deepEqual(imageMetadata("a.jpeg", jpeg([0xe1, ascii("Exif\0\0ab")])), [
    "EXIF",
  ]);
  assert.deepEqual(
    imageMetadata(
      "a.jpg",
      jpeg([0xe1, ascii("http://ns.adobe.com/xap/1.0/\0x")]),
    ),
    ["XMP"],
  );
  assert.deepEqual(
    imageMetadata("a.jpg", jpeg([0xed, ascii("Photoshop 3.0\0")])),
    ["IPTC"],
  );

  const enc = (s: string) => new TextEncoder().encode(s);
  assert.deepEqual(
    imageMetadata("a.svg", enc('<svg xmlns="x"><path d="M0 0"/></svg>')),
    [],
  );
  assert.deepEqual(
    imageMetadata("a.svg", enc("<svg><METADATA><rdf/></METADATA></svg>")),
    ["SVG metadata"],
  );
  // other types and truncated files never throw
  assert.deepEqual(
    imageMetadata("favicon.ico", Uint8Array.from([0, 0, 1, 0])),
    [],
  );
  assert.deepEqual(imageMetadata("a.png", Uint8Array.from([0x89, 0x50])), []);
  assert.deepEqual(
    imageMetadata("a.jpg", Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0xff])),
    [],
  );
});

test("g16 reports each file once per kind, with masked paths", () => {
  const ctx = makeCtx({
    repoImages: [
      {
        path: "public/zorblax.png",
        bytes: 1,
        data: png(["tEXt", [1]], ["eXIf", [1]]),
      },
      { path: "public/ok.png", bytes: 1, data: png() },
    ],
  });
  const v = g16(ctx);
  assert.deepEqual(
    v.map((x) => [x.rule, x.level, x.detail]),
    [
      ["G16", "fail", "image metadata: PNG text"],
      ["G16", "fail", "image metadata: EXIF"],
    ],
  );
  assert.ok(!JSON.stringify(v).includes("zorblax"));
});
