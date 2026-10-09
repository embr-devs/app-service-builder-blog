import { getCollection, type CollectionEntry } from "astro:content";
import { validateSlug } from "./format";
import { isAuthorId, authors, type Author } from "../data/authors";
import { validateAuthorDetails, validateAuthorPhoto } from "./authors";
import { isTopicId, topics } from "../data/topics";

export type Post = CollectionEntry<"posts">;

export async function getPosts(): Promise<Post[]> {
  for (const id of Object.keys(authors)) {
    await validateAuthorPhoto(id, getAuthor(id));
  }
  const entries = await getCollection("posts");
  const slugs = new Set<string>();
  for (const post of entries) {
    validateSlug(post.id);
    if (slugs.has(post.id)) throw new Error(`Duplicate post route: ${post.id}`);
    slugs.add(post.id);
  }
  const previewDrafts = import.meta.env.DEV && process.env.BLOG_PREVIEW_DRAFTS === "1";
  const visible = entries.filter((post) => !post.data.draft || previewDrafts);
  if (entries.filter((post) => !post.data.draft && post.data.featured).length > 1) {
    throw new Error("Only one published post may be featured.");
  }
  return visible.sort((a, b) =>
    b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
}

export function getAuthor(id: string): Author {
  if (!isAuthorId(id)) throw new Error(`Unknown author: ${id}`);
  const author = authors[id];
  validateAuthorDetails(id, author);
  return author;
}

export function getTopic(id: string) {
  if (!isTopicId(id)) throw new Error(`Unknown topic: ${id}`);
  return topics[id];
}
