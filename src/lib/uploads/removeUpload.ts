import { unlink } from "node:fs/promises";
import { basename, join } from "node:path";

/** Where uploaded images live; the same location the upload and read routes use. */
export const UPLOAD_DIR =
  process.env.NODE_ENV === "production"
    ? "/app/uploads"
    : join(process.cwd(), "public", "uploads");

const UPLOAD_URL_PREFIXES = ["/api/uploads/", "/uploads/"] as const;

export type RemoveUploadResult =
  | "removed"
  | "absent"
  /** An external address or a name that cannot be a file this app stored. */
  | "skipped";

/**
 * Deletes one stored image by the address kept in the database.
 *
 * Unlike the single-image routes this does not swallow a failure: the daily
 * account purge must know when a file could not be removed, so it can keep the
 * account and try again instead of leaving personal files behind.
 *
 * SECURITY: the name comes from the database but is joined into a path, so only
 * a plain file name is accepted. The upload route generates names of random hex
 * plus an extension; anything with a separator or a parent reference cannot be
 * one of those and is skipped, never followed.
 *
 * @throws when the file exists but cannot be deleted
 */
export async function removeUploadedFile(url: string | null | undefined): Promise<RemoveUploadResult> {
  const prefix = url ? UPLOAD_URL_PREFIXES.find((candidate) => url.startsWith(candidate)) : undefined;
  if (!url || !prefix) return "skipped";
  // Everything after the prefix must be one plain file name: no further path
  // segment, no parent reference, no NUL byte.
  const name = url.slice(prefix.length);
  if (name === "" || name === "." || name === ".." || name.includes("\0") || basename(name) !== name) {
    return "skipped";
  }
  try {
    await unlink(join(UPLOAD_DIR, name));
    return "removed";
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return "absent";
    throw error;
  }
}
