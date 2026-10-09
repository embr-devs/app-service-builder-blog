export interface SearchablePost {
  title: string;
  summary: string;
  tags: readonly string[];
}

export function matchesPost(
  post: SearchablePost,
  query: string,
  topic: string,
): boolean {
  if (topic && !post.tags.includes(topic)) return false;
  const terms = query.trim().toLocaleLowerCase("en").split(/\s+/).filter(Boolean);
  const searchable = `${post.title} ${post.summary} ${post.tags.join(" ").replaceAll("-", " ")}`.toLocaleLowerCase("en");
  return terms.every((term) => searchable.includes(term));
}
