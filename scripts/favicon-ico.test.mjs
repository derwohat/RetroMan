// public/favicon.ico must be a real ICO with the four sizes the Codebook asks
// for (product-standards.md "favicon.ico für jede App"), and the page head must
// name it first. A password manager's icon service reads only /favicon.ico; an
// ICO with one image, or a renamed PNG, gives it nothing to choose from.
//
//   node --test scripts/favicon-ico.test.mjs
//
// The file is written by scripts/generate-app-icons.mjs. That it is served
// without a session is the proxy matcher's job (favicon\.ico is excluded there).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_SIZES = [16, 32, 48, 64];
const ICO_HEADER_BYTES = 6;
const ICO_ENTRY_BYTES = 16;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Directory entries of an ICO file, each with the image bytes it points to. */
function readIco(buffer) {
  assert.equal(buffer.readUInt16LE(0), 0, "reserved field must be 0");
  assert.equal(buffer.readUInt16LE(2), 1, "type must be 1 (icon), not 2 (cursor)");
  const count = buffer.readUInt16LE(4);
  const entries = [];
  for (let i = 0; i < count; i++) {
    const at = ICO_HEADER_BYTES + i * ICO_ENTRY_BYTES;
    const length = buffer.readUInt32LE(at + 8);
    const offset = buffer.readUInt32LE(at + 12);
    assert.ok(offset + length <= buffer.length, `image ${i} points past the end of the file`);
    entries.push({
      width: buffer[at] || 256,
      height: buffer[at + 1] || 256,
      image: buffer.subarray(offset, offset + length),
    });
  }
  return entries;
}

test("favicon.ico is a real ICO with 16, 32, 48 and 64 px", () => {
  const entries = readIco(readFileSync(join(root, "public/favicon.ico")));
  assert.deepEqual(entries.map((e) => e.width), EXPECTED_SIZES);
  for (const { width, height, image } of entries) {
    assert.equal(height, width, `${width}px entry is not square`);
    assert.ok(image.subarray(0, 8).equals(PNG_SIGNATURE), `${width}px entry is not a PNG`);
    // IHDR follows the signature: length (4), type (4), then width and height.
    assert.equal(image.readUInt32BE(16), width, `${width}px entry holds a PNG of another width`);
    assert.equal(image.readUInt32BE(20), height, `${width}px entry holds a PNG of another height`);
  }
});

test("the page head names favicon.ico first, with all four sizes", () => {
  const layout = readFileSync(join(root, "src/app/layout.tsx"), "utf8");
  const iconList = layout.match(/icon:\s*\[([\s\S]*?)\]/);
  assert.ok(iconList, "metadata.icons.icon not found in layout.tsx");
  const firstUrl = iconList[1].match(/url:\s*"([^"]+)"/);
  assert.equal(firstUrl?.[1], "/favicon.ico");
  assert.match(iconList[1], /sizes:\s*"16x16 32x32 48x48 64x64"/);
});
