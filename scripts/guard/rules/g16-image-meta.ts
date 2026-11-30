import { locationRedactor } from "./g14-identifiers.ts";
import type { SourceContext, SourceRule, Violation } from "../types.ts";

type Kind = "EXIF" | "XMP" | "IPTC" | "PNG text" | "SVG metadata";

const ascii = (d: Uint8Array, at: number, len: number): string =>
  String.fromCharCode(...d.subarray(at, at + len));
const startsWith = (d: Uint8Array, bytes: number[]): boolean =>
  bytes.every((b, i) => d[i] === b);

function pngKinds(d: Uint8Array): Kind[] {
  const out: Kind[] = [];
  const view = new DataView(d.buffer, d.byteOffset, d.byteLength);
  for (let at = 8; at + 8 <= d.length;) {
    const len = view.getUint32(at);
    const type = ascii(d, at + 4, 4);
    if (type === "eXIf") out.push("EXIF");
    else if (type === "tEXt" || type === "iTXt" || type === "zTXt")
      out.push("PNG text");
    at += 12 + len;
  }
  return out;
}

function webpKinds(d: Uint8Array): Kind[] {
  const out: Kind[] = [];
  const view = new DataView(d.buffer, d.byteOffset, d.byteLength);
  for (let at = 12; at + 8 <= d.length;) {
    const type = ascii(d, at, 4);
    const len = view.getUint32(at + 4, true);
    if (type === "EXIF") out.push("EXIF");
    else if (type === "XMP ") out.push("XMP");
    at += 8 + len + (len % 2);
  }
  return out;
}

function jpegKinds(d: Uint8Array): Kind[] {
  const out: Kind[] = [];
  let at = 2;
  while (at + 4 <= d.length) {
    if (d[at] !== 0xff) break;
    const marker = d[at + 1];
    if (marker === 0xff) {
      at += 1; // fill byte
      continue;
    }
    if (marker === 0xda || marker === 0xd9) break; // image data follows
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      at += 2; // no length
      continue;
    }
    const len = (d[at + 2] << 8) | d[at + 3];
    if (marker === 0xe1) {
      const head = ascii(d, at + 4, 29);
      if (head.startsWith("Exif")) out.push("EXIF");
      else if (head.startsWith("http://ns.adobe.com/xap")) out.push("XMP");
    } else if (marker === 0xed) out.push("IPTC");
    if (len < 2) break;
    at += 2 + len;
  }
  return out;
}

/** Metadata kinds found in an image file: EXIF, XMP, IPTC, PNG text chunks, an SVG metadata element. */
export function imageMetadata(path: string, data: Uint8Array): string[] {
  let kinds: Kind[] = [];
  const lower = path.toLowerCase();
  if (lower.endsWith(".svg")) {
    if (/<metadata[\s>/]/i.test(new TextDecoder().decode(data)))
      kinds = ["SVG metadata"];
  } else if (startsWith(data, [0x89, 0x50, 0x4e, 0x47])) kinds = pngKinds(data);
  else if (
    startsWith(data, [0x52, 0x49, 0x46, 0x46]) &&
    ascii(data, 8, 4) === "WEBP"
  )
    kinds = webpKinds(data);
  else if (startsWith(data, [0xff, 0xd8])) kinds = jpegKinds(data);
  return [...new Set(kinds)];
}

export const g16: SourceRule = (ctx: SourceContext): Violation[] => {
  const redact = locationRedactor(ctx.terms);
  return ctx.repoImages.flatMap((img) =>
    imageMetadata(img.path, img.data).map((kind) => ({
      rule: "G16" as const,
      level: "fail" as const,
      file: redact(img.path),
      path: "(image)",
      detail: `image metadata: ${kind}`,
    })),
  );
};
