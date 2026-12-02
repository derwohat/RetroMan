/**
 * Which kind of picture a file really is, decided by its first bytes.
 *
 * Security-relevant. The upload route trusts the type the browser claims and the
 * extension in the file name; both are chosen by the sender. A file stored
 * under a name the sender picked is served from our own address, so what it is
 * must come from its content: only these four formats, no SVG (it can carry
 * script), and the stored extension follows the sniffed type, never the name.
 */

export type SniffedImage = { ext: "jpg" | "png" | "gif" | "webp"; mime: "image/jpeg" | "image/png" | "image/gif" | "image/webp" };

const startsWith = (bytes: Uint8Array, signature: readonly number[], offset = 0): boolean =>
  bytes.length >= offset + signature.length && signature.every((b, i) => bytes[offset + i] === b);

const ascii = (text: string): number[] => [...text].map((c) => c.charCodeAt(0));

export function sniffImage(bytes: Uint8Array): SniffedImage | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { ext: "jpg", mime: "image/jpeg" };
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: "png", mime: "image/png" };
  if (startsWith(bytes, ascii("GIF87a")) || startsWith(bytes, ascii("GIF89a"))) return { ext: "gif", mime: "image/gif" };
  // WebP is a RIFF container: "RIFF", four bytes of size, then "WEBP".
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8)) return { ext: "webp", mime: "image/webp" };
  return null;
}
