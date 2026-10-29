import { getCollection, type CollectionEntry } from "astro:content";
import { sitePath } from "./urls";

export type RoadmapItem = CollectionEntry<"roadmap">;
export const workflows = ["Backlog", "In progress", "Done"] as const;
export const availabilities = ["Not yet available", "Private preview", "Public preview", "GA"] as const;
export const availabilityKey = (value: string) => value.toLowerCase().replaceAll(" ", "-");
export const roadmapUrl = (id: string) => sitePath(`/roadmap.html?item=${id}#feature-${id}`);
export const roadmapDiscussionKey = (id: string) => `/roadmap/${id}.html`;
export async function getRoadmap() {
  const items = await getCollection("roadmap");
  const numbers = new Set<number>();
  for (const item of items) {
    if (numbers.has(item.data.number)) throw new Error(`Duplicate roadmap item number: ${item.data.number}.`);
    numbers.add(item.data.number);
  }
  return items.filter(({ data }) => !data.draft)
    .sort((a, b) => a.data.title.localeCompare(b.data.title));
}
export function completedItems(items: RoadmapItem[]) {
  return items.filter((item) => item.data.workflow === "Done").sort((a, b) =>
    (b.data.completedDate ?? "").localeCompare(a.data.completedDate ?? "") || a.id.localeCompare(b.id));
}
