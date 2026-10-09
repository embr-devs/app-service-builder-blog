import { getCollection, type CollectionEntry } from "astro:content";
import { validateSlug } from "./format";
import { isAuthorId, authors } from "../data/authors";
import { isTopicId, topics } from "../data/topics";

export type Post = CollectionEntry<"posts">;

export async function getPosts(): Promise<Post[]> {
  const entries = await getCollection("posts");
  const slugs = new Set<string>();
  for (const post of entries) {
    validateSlug(post.id);
    if (slugs.has(post.id)) throw new Error(`Duplicate post route: ${post.id}`);
    slugs.add(post.id);
  }
  const published = entries.filter((post) => !post.data.draft);
  if (published.filter((post) => post.data.featured).length > 1) {
    throw new Error("Only one published post may be featured.");
  }
  return published.sort((a, b) =>
    b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
}

export function getAuthor(id: string) {
  if (!isAuthorId(id)) throw new Error(`Unknown author: ${id}`);
  return authors[id];
}

export function getTopic(id: string) {
  if (!isTopicId(id)) throw new Error(`Unknown topic: ${id}`);
  return topics[id];
}
