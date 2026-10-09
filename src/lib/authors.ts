import { realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type { Author } from "../data/authors.ts";
import { validateSlug } from "./format.ts";

function validateSocialUrl(id: string, network: "linkedin" | "github", value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Author "${id}" has an invalid ${network} profile URL.`);
  }
  const validHost = network === "github"
    ? url.hostname === "github.com"
    : ["linkedin.com", "www.linkedin.com"].includes(url.hostname);
  const validPath = network === "github"
    ? /^\/[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?\/?$/i.test(url.pathname)
    : /^\/in\/[a-z0-9_%.-]+\/?$/i.test(url.pathname);
  if (url.protocol !== "https:" || !validHost || !validPath || url.port
    || url.username || url.password || url.search || url.hash || /[\s\\]/u.test(value)) {
    throw new Error(`Author "${id}" needs a direct HTTPS ${network} profile URL without credentials, tracking parameters, or fragments.`);
  }
}

export function validateAuthorDetails(id: string, author: Author): void {
  validateSlug(id);
  if (!author.name.trim()) throw new Error(`Author "${id}" needs a display name.`);
  if (!/^[\p{L}\p{N}]{1,3}$/u.test(author.initials)) {
    throw new Error(`Author "${id}" needs one to three initials for the photo fallback.`);
  }
  if (author.role !== undefined && !author.role.trim()) {
    throw new Error(`Author "${id}" has an empty role. Supply it or omit the field.`);
  }
  if (author.photo !== undefined
    && !/^\/assets\/authors\/[a-z0-9][a-z0-9._-]*\.(?:jpe?g|png|webp|avif|svg)$/i.test(author.photo)) {
    throw new Error(`Author "${id}" photo must be a local image file under /assets/authors/.`);
  }
  if (author.linkedin !== undefined) validateSocialUrl(id, "linkedin", author.linkedin);
  if (author.github !== undefined) validateSocialUrl(id, "github", author.github);
}

export async function validateAuthorPhoto(id: string, author: Author, publicDirectory = "public"): Promise<void> {
  validateAuthorDetails(id, author);
  if (!author.photo) return;
  try {
    const root = await realpath(publicDirectory);
    const path = await realpath(resolve(root, `.${author.photo}`));
    const rel = relative(root, path);
    if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
      throw new Error(`Author "${id}" photo resolves outside the public assets directory.`);
    }
    if (!(await stat(path)).isFile()) {
      throw new Error(`Author "${id}" photo is not an image file: ${author.photo}`);
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      throw new Error(`Author "${id}" photo is missing. Add public${author.photo} or omit photo to use initials.`, { cause: error });
    }
    throw error;
  }
}
