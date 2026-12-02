import { getCollection, type CollectionEntry } from "astro:content";
import { sitePath } from "./urls";

export type RoadmapItem = CollectionEntry<"roadmap">;
export const workflows = ["Backlog", "In progress", "Done"] as const;
export const workflowLabel = (workflow: RoadmapItem["data"]["workflow"]) => workflow === "Done" ? "Shipped" : workflow;
export const doneLimit = 6;
export const availabilities = ["Not yet available", "Private preview", "Public preview", "GA"] as const;
export const availabilityKey = (value: string) => value.toLowerCase().replaceAll(" ", "-");
export const roadmapUrl = (id: string) => sitePath(`/roadmap.html?item=${id}#feature-${id}`);
export const roadmapDiscussionKey = (id: string) => `/roadmap/${id}.html`;
export const estimatedEta = (item: RoadmapItem) => item.data.workflow !== "Done" && item.data.estimatedQuarter
  ? `${item.data.estimatedQuarter.slice(5)} ${item.data.estimatedQuarter.slice(0, 4)}`
  : undefined;
export async function getRoadmap() {
  const items = await getCollection("roadmap");
  const numbers = new Set<number>();
  const publicIds = new Set(items.filter(({ data }) => !data.draft).map(item => item.id));
  for (const item of items) {
    if (numbers.has(item.data.number)) throw new Error(`Duplicate roadmap item number: ${item.data.number}.`);
    numbers.add(item.data.number);
    if (item.data.relatedItem && (item.data.relatedItem === item.id || !publicIds.has(item.data.relatedItem))) {
      throw new Error(`Invalid related public roadmap item for ${item.id}: ${item.data.relatedItem}.`);
    }
  }
  return items.filter(({ data }) => !data.draft)
    .sort((a, b) => a.data.title.localeCompare(b.data.title));
}
export const historyPageSize = 15;
export const completionQuarter = (item: RoadmapItem) => {
  const date = item.data.workflow === "Done" ? item.data.completedDate : undefined;
  return date ? `Q${Math.ceil(Number(date.slice(5, 7)) / 3)} ${date.slice(0, 4)}` : undefined;
};
export function completedGroups(items: RoadmapItem[]) {
  const groups: { label: string; items: RoadmapItem[] }[] = [];
  for (const item of completedItems(items)) {
    const label = completionQuarter(item) ?? "Completion date not recorded";
    const group = groups.at(-1)?.label === label ? groups.at(-1) : undefined;
    if (group) group.items.push(item); else groups.push({ label, items: [item] });
  }
  return groups;
}
export function completedItems(items: RoadmapItem[]) {
  return items.filter((item) => item.data.workflow === "Done").sort((a, b) =>
    (b.data.completedDate ?? "").localeCompare(a.data.completedDate ?? "") || a.id.localeCompare(b.id));
}
