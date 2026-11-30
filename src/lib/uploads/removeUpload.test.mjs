import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The upload directory is fixed when the module loads (cwd/public/uploads outside production),
// so work from a throwaway working directory.
const work = mkdtempSync(join(tmpdir(), "retroman-upload-test-"));
const uploads = join(work, "public", "uploads");
mkdirSync(uploads, { recursive: true });
const previousCwd = process.cwd();
process.chdir(work);
const { removeUploadedFile } = await import("./removeUpload.ts");
test.after(() => { process.chdir(previousCwd); rmSync(work, { recursive: true, force: true }); });

test("removes a stored image by its address", async () => {
  writeFileSync(join(uploads, "aabbcc.jpg"), "x");
  assert.equal(await removeUploadedFile("/api/uploads/aabbcc.jpg"), "removed");
  assert.equal(existsSync(join(uploads, "aabbcc.jpg")), false);
});

test("also understands the older address form", async () => {
  writeFileSync(join(uploads, "old.png"), "x");
  assert.equal(await removeUploadedFile("/uploads/old.png"), "removed");
});

test("a file that is already gone is not an error", async () => {
  assert.equal(await removeUploadedFile("/api/uploads/missing.jpg"), "absent");
});

test("an external address or an empty value is skipped", async () => {
  assert.equal(await removeUploadedFile("https://example.invalid/cover.jpg"), "skipped");
  assert.equal(await removeUploadedFile(null), "skipped");
  assert.equal(await removeUploadedFile(undefined), "skipped");
  assert.equal(await removeUploadedFile(""), "skipped");
});

test("a name that tries to leave the directory is never followed", async () => {
  const outside = join(work, "public", "secret.txt");
  writeFileSync(outside, "keep me");
  for (const url of ["/api/uploads/../secret.txt", "/api/uploads/..", "/api/uploads/.", "/api/uploads/", "/api/uploads/a\0b.jpg"]) {
    assert.equal(await removeUploadedFile(url), "skipped", url);
  }
  assert.equal(existsSync(outside), true);
});

test("a real failure is raised, not swallowed", async () => {
  // A directory with that name: unlink fails with EISDIR/EPERM, not ENOENT.
  mkdirSync(join(uploads, "adir.jpg"));
  await assert.rejects(() => removeUploadedFile("/api/uploads/adir.jpg"));
});
