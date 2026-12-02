#!/usr/bin/env node
// Body checks for published articles. Frontmatter rules live in src/content.config.ts.
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const MIN_BODY_WORDS = 120;

const MEDIA_SOURCE = /^\.\/media\/([A-Za-z0-9][A-Za-z0-9._-]*)$/;

function splitFrontmatter(source) {
  const match = source.replace(/\r\n?/g, "\n").match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return { frontmatter: "", body: source, offset: 0 };
  return { frontmatter: match[1], body: source.slice(match[0].length), offset: match[0].split("\n").length - 1 };
}

export function isDraft(frontmatter) {
  return /^draft:\s*true\s*(?:#.*)?$/m.test(frontmatter);
}

// Blank out fenced code and HTML comments so their contents are never treated as headings, images, or prose.
function proseLines(body) {
  const lines = body.split("\n");
  let fence = null;
  let comment = false;
  return lines.map((line) => {
    if (fence) {
      if (new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`).test(line)) fence = null;
      return "";
    }
    const open = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (open) { fence = open[1]; return ""; }
    let text = line;
    if (comment) {
      const end = text.indexOf("-->");
      if (end === -1) return "";
      text = text.slice(end + 3);
      comment = false;
    }
    text = text.replace(/<!--[\s\S]*?-->/g, "");
    const start = text.indexOf("<!--");
    if (start !== -1) { text = text.slice(0, start); comment = true; }
    return text.replace(/`[^`]*`/g, "``");
  });
}

function attribute(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{\\s*([A-Za-z_$][\\w$]*)\\s*\\}|\\{\\s*"([^"]*)"\\s*\\}|\\{\\s*'([^']*)'\\s*\\})`));
  if (!match) return undefined;
  const [, double, single, identifier, jsDouble, jsSingle] = match;
  return identifier ? { identifier } : { value: double ?? single ?? jsDouble ?? jsSingle };
}

export function validatePostBody({ source, mediaFiles = [] }) {
  const { frontmatter, body, offset } = splitFrontmatter(source);
  if (isDraft(frontmatter)) return [];
  const issues = [];
  const report = (index, message) => issues.push(`line ${index + offset + 1}: ${message}`);
  const lines = proseLines(body);
  const media = new Set(mediaFiles);
  const imports = new Map();
  for (const line of lines) {
    const imported = line.match(/^\s*import\s+([A-Za-z_$][\w$]*)\s+from\s+["']([^"']+)["']/);
    if (imported) imports.set(imported[1], imported[2]);
  }

  const checkSource = (index, src, label) => {
    const file = src?.match(MEDIA_SOURCE)?.[1];
    if (!file) report(index, `${label} must use a colocated ./media/<file> path (found ${JSON.stringify(src ?? "")}).`);
    else if (!media.has(file)) report(index, `${label} ${src} does not exist in this post's media/ folder.`);
  };

  let previousLevel = 1;
  const checkHeading = (index, level) => {
    if (level === 1) report(index, "Remove the body H1; the layout renders the title as the page H1. Start sections at H2.");
    else if (level > previousLevel + 1) report(index, `Heading jumps from H${previousLevel} to H${level}; don't skip heading levels.`);
    previousLevel = level;
  };

  lines.forEach((line, index) => {
    const atx = line.match(/^ {0,3}(#{1,6})(?:\s|$)/);
    if (atx) checkHeading(index, atx[1].length);
    else if (index > 0 && lines[index - 1].trim() && !/^\s*(?:[-*+>|]|\d+\.|<|import\s|export\s)/.test(lines[index - 1])) {
      if (/^ {0,3}=+\s*$/.test(line)) checkHeading(index, 1);
      else if (/^ {0,3}-+\s*$/.test(line)) checkHeading(index, 2);
    }
    for (const [, level] of line.matchAll(/<h([1-6])\b/gi)) checkHeading(index, Number(level));

    for (const match of line.matchAll(/!\[([^\]]*)\]\(\s*<?([^\s)>]*)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g)) {
      if (!match[1].trim()) report(index, `Image ${match[2]} needs alt text.`);
      checkSource(index, match[2], "Image");
    }
    if (/!\[[^\]]*\]\[[^\]]*\]/.test(line)) report(index, "Use inline ![alt](./media/<file>) images, not reference-style images.");

  });

  const text = lines.join("\n");
  for (const match of text.matchAll(/<(img|Image|Picture)\b[^>]*>/g)) {
    const [tag, name] = match;
    const index = text.slice(0, match.index).split("\n").length - 1;
    const alt = attribute(tag, "alt");
    if (!alt || (alt.value !== undefined && !alt.value.trim())) report(index, `<${name}> needs non-empty alt text.`);
    const src = attribute(tag, "src");
    if (src?.identifier) {
      if (imports.has(src.identifier)) checkSource(index, imports.get(src.identifier), `<${name}> import`);
      else report(index, `<${name}> src {${src.identifier}} must be imported from ./media/.`);
    } else checkSource(index, src?.value, `<${name}>`);
  }

  const words = lines
    .filter(line => !/^\s*(?:import|export)\s/.test(line))
    .join("\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [];
  if (words.length < MIN_BODY_WORDS) {
    issues.push(`Body has ${words.length} words; published posts need at least ${MIN_BODY_WORDS}. Keep stubs as drafts.`);
  }
  return issues;
}

export async function validatePosts(root) {
  const failures = [];
  const files = (await readdir(root, { recursive: true })).filter(name => /(?:^|[\\/])index\.mdx?$/.test(name)).sort();
  for (const name of files) {
    const path = join(root, name);
    const mediaFiles = await readdir(join(dirname(path), "media")).catch(() => []);
    const issues = validatePostBody({ source: await readFile(path, "utf8"), mediaFiles });
    for (const issue of issues) failures.push(`${relative(process.cwd(), path)}: ${issue}`);
  }
  return { checked: files.length, failures };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const root = process.argv[2] ?? fileURLToPath(new URL("../src/content/posts/", import.meta.url));
  const { checked, failures } = await validatePosts(root);
  if (failures.length) {
    console.error(`Post body validation failed:\n${failures.map(line => `  - ${line}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`Post body validation passed for ${checked} article(s); drafts are skipped.`);
}
