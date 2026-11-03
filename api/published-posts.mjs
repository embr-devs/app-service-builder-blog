export function publishedPostSlugs(entries) {
  if (!Array.isArray(entries)) throw new Error("Missing published search entries.");
  const slugs = entries.filter(entry => entry.kind === "Article").map(entry => {
    const match = typeof entry.url === "string"
      && /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*posts\/([a-z0-9]+(?:-[a-z0-9]+)*)\.html$/.exec(entry.url);
    if (!match) throw new Error("Invalid published article URL.");
    return match[1];
  }).sort();
  if (new Set(slugs).size !== slugs.length) throw new Error("Duplicate published article slugs.");
  return slugs;
}
