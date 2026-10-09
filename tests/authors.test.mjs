import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { authors } from "../src/data/authors.ts";
import { validateAuthorDetails, validateAuthorPhoto } from "../src/lib/authors.ts";

const author = { name: "Fixture author", initials: "FA" };
const image = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#6040aa"/></svg>';

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "builder-author-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const publicDirectory = join(directory, "public");
  await mkdir(join(publicDirectory, "assets/authors"), { recursive: true });
  return { directory, publicDirectory };
}

test("registered author profiles validate, and optional details can be omitted", async () => {
  validateAuthorDetails("fixture-author", author);
  validateAuthorDetails("fixture-author", { ...author, name: "Éléonore", initials: "É" });
  for (const [id, profile] of Object.entries(authors)) {
    await validateAuthorPhoto(id, profile);
  }
});

test("author IDs, names, initials, and supplied roles cannot be invalid or blank", () => {
  assert.throws(() => validateAuthorDetails("../author", author), /Invalid route slug/);
  for (const invalid of [
    { name: " " }, { initials: "" }, { initials: "ABCD" },
    { initials: "<>" }, { role: "" }, { role: "   " },
  ]) {
    assert.throws(() => validateAuthorDetails("fixture-author", { ...author, ...invalid }), /Author/);
  }
});

test("only direct HTTPS LinkedIn and GitHub profile links are accepted", () => {
  for (const linkedin of [
    "https://www.linkedin.com/in/fixture-author/",
    "https://linkedin.com/in/fixture-author",
  ]) validateAuthorDetails("fixture-author", { ...author, linkedin });
  validateAuthorDetails("fixture-author", { ...author, github: "https://github.com/fixture-author" });

  const invalidGithub = [
    "", "http://github.com/fixture-author", "javascript:alert(1)",
    "https://github.com.evil.example/fixture-author",
    "https://github.com/fixture-author/repository", "https://github.com/",
    "https://github.com/fixture-author?tab=repositories", "https://github.com/fixture-author#bio",
    "https://fixture:invalid@github.com/fixture-author", "https://github.com:8443/fixture-author",
    "https://git\thub.com/fixture-author", "https://github.com\\fixture-author",
  ];
  for (const github of invalidGithub) {
    assert.throws(() => validateAuthorDetails("fixture-author", { ...author, github }), /github profile URL/);
  }
  for (const linkedin of [
    "https://linkedin.com/company/fixture-company", "https://linkedin.com/feed/",
    "https://other.example/in/fixture-author", "https://linkedin.com/in/fixture-author?tracking=1",
  ]) {
    assert.throws(() => validateAuthorDetails("fixture-author", { ...author, linkedin }), /linkedin profile URL/);
  }
});

test("photo paths must be safe supported filenames in the local author directory", () => {
  for (const photo of [
    "", "https://github.com/avatar.png", "/assets/authors/../portrait.png",
    "/assets/authors/nested/portrait.png", "/assets/brand/logo.svg",
    "/assets/authors/portrait.gif", "/assets/authors/portrait.webp?x=1",
  ]) {
    assert.throws(() => validateAuthorDetails("fixture-author", { ...author, photo }), /local image file/);
  }
  for (const extension of ["jpg", "jpeg", "png", "webp", "avif", "svg"]) {
    validateAuthorDetails("fixture-author", { ...author, photo: `/assets/authors/fixture-author.${extension}` });
  }
});

test("photo assets must exist as files; initials need no photo file", async (t) => {
  const { publicDirectory } = await fixture(t);
  await validateAuthorPhoto("fixture-author", author, publicDirectory);
  const profile = { ...author, photo: "/assets/authors/fixture-author.svg" };
  await assert.rejects(validateAuthorPhoto("fixture-author", profile, publicDirectory), /photo is missing/);
  await writeFile(join(publicDirectory, "assets/authors/fixture-author.svg"), image);
  await validateAuthorPhoto("fixture-author", profile, publicDirectory);
  await mkdir(join(publicDirectory, "assets/authors/not-a-file.svg"));
  await assert.rejects(validateAuthorPhoto("fixture-author", { ...author, photo: "/assets/authors/not-a-file.svg" }, publicDirectory), /not an image file/);
});

test("author photo symlinks cannot publish files outside the public asset directory", async (t) => {
  const { directory, publicDirectory } = await fixture(t);
  const outside = join(directory, "outside.svg");
  await writeFile(outside, image);
  await symlink(outside, join(publicDirectory, "assets/authors/fixture-author.svg"));
  await assert.rejects(validateAuthorPhoto("fixture-author", { ...author, photo: "/assets/authors/fixture-author.svg" }, publicDirectory), /outside the public assets directory/);
});
