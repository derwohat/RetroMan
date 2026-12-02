import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { UPLOAD_DIR, removeUploadedFile } from "@/lib/uploads/removeUpload";

/** Address under which the read route serves a stored file. */
export const UPLOAD_URL_PREFIX = "/api/uploads/";

/**
 * Every stored file that belongs to the entries matching `where`: their images
 * and the photo of a grading case. Collected BEFORE the rows are deleted, because
 * the addresses go with the rows.
 */
export async function collectItemFileUrls(where: Prisma.ItemWhereInput): Promise<string[]> {
  const [images, gradings] = await Promise.all([
    prisma.itemImage.findMany({ where: { item: where }, select: { url: true, filePath: true } }),
    prisma.gradingInfo.findMany({ where: { item: where, caseImagePath: { not: null } }, select: { caseImagePath: true } }),
  ]);
  const urls: string[] = [];
  for (const i of images) {
    if (i.url) urls.push(i.url);
    if (i.filePath) urls.push(i.filePath);
  }
  for (const g of gradings) if (g.caseImagePath) urls.push(g.caseImagePath);
  return urls;
}

/**
 * Removes files after the rows that pointed to them are gone. A failure is
 * logged and counted, not thrown: the person's deletion has happened and must
 * not be reported as failed over a file. (The account purge does it the other
 * way round, on purpose: there a file that stays blocks the account.)
 *
 * @returns how many files could not be removed
 */
export async function removeFilesQuietly(urls: readonly string[]): Promise<number> {
  let failed = 0;
  for (const url of urls) {
    try {
      await removeUploadedFile(url);
    } catch (error) {
      failed += 1;
      console.error("[uploads] a file could not be removed", error);
    }
  }
  return failed;
}

/**
 * Stores bytes under a fresh random name with the given extension and returns
 * the address the read route serves it from. The extension comes from the
 * sniffed content (see sniffImage), never from the name the sender chose.
 */
export async function storeUpload(bytes: Uint8Array, ext: string): Promise<string> {
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(join(UPLOAD_DIR, name), bytes);
  return `${UPLOAD_URL_PREFIX}${name}`;
}
