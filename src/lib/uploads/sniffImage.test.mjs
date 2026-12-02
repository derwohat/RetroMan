import test from "node:test";
import assert from "node:assert/strict";
import { sniffImage } from "./sniffImage.ts";

const bytes = (...b) => new Uint8Array(b);
const text = (s) => new TextEncoder().encode(s);

test("the four allowed formats are recognised by their first bytes", () => {
  assert.deepEqual(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10)), { ext: "jpg", mime: "image/jpeg" });
  assert.deepEqual(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0)), { ext: "png", mime: "image/png" });
  assert.deepEqual(sniffImage(text("GIF89a\x01\x00")), { ext: "gif", mime: "image/gif" });
  assert.deepEqual(sniffImage(text("GIF87a\x01\x00")), { ext: "gif", mime: "image/gif" });
  assert.deepEqual(sniffImage(new Uint8Array([...text("RIFF"), 0x24, 0, 0, 0, ...text("WEBPVP8 ")])), { ext: "webp", mime: "image/webp" });
});

test("what a file is called or claims to be does not matter, only its content", () => {
  // HTML and script with an image name and an image type in the request.
  assert.equal(sniffImage(text("<!doctype html><script>alert(1)</script>")), null);
  assert.equal(sniffImage(text("<svg xmlns='http://www.w3.org/2000/svg'><script>1</script></svg>")), null);
  assert.equal(sniffImage(text("<?xml version='1.0'?><svg/>")), null);
});

test("other containers and near misses are refused", () => {
  assert.equal(sniffImage(new Uint8Array([...text("RIFF"), 0x24, 0, 0, 0, ...text("WAVEfmt ")])), null); // RIFF, but audio
  assert.equal(sniffImage(text("GIF90a")), null);
  assert.equal(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47)), null); // PNG signature cut short
  assert.equal(sniffImage(bytes(0xff, 0xd8)), null); // two bytes of a JPEG are not enough
  assert.equal(sniffImage(text("%PDF-1.7")), null);
  assert.equal(sniffImage(text("MZ\x90\x00")), null);
});

test("an empty file is not an image", () => {
  assert.equal(sniffImage(new Uint8Array(0)), null);
});
