import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob, file } from "astro/loaders";
import { isAuthorId } from "./data/authors";
import { isTopicId } from "./data/topics";

const SUMMARY_MIN = 50;
const SUMMARY_MAX = 220;

const posts = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/posts",
    generateId: ({ entry }) => entry,
  }),
  schema: ({ image }) => z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    date: z.coerce.date(),
    author: z.string().refine(isAuthorId, "Unknown author; add it to src/data/authors.ts."),
    tags: z.array(z.string().refine(isTopicId, "Unknown topic; add it to src/data/topics.ts."))
      .min(1).refine((tags) => new Set(tags).size === tags.length, "Tags must be unique."),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    demo: z.boolean().default(false),
    image: z.object({
      src: z.preprocess((value, context) => {
        if (typeof value !== "string" || !/^\.\/media\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:svg|jpg)$/.test(value)) {
          context.addIssue({ code: "custom", message: "Use a colocated ./media/<cover-name>.svg or .jpg." });
          return z.NEVER;
        }
        return value;
      }, image()),
      alt: z.string().trim().min(1),
      caption: z.string().trim().min(1).optional(),
    }).optional(),
  }).superRefine((post, context) => {
    // Drafts stay permissive; these publication requirements apply once draft is false.
    if (post.draft) return;
    if (!post.image) {
      context.addIssue({ code: "custom", path: ["image"], message: "Published posts need a cover image with alt text." });
    }
    const length = post.summary.trim().length;
    if (length < SUMMARY_MIN || length > SUMMARY_MAX) {
      context.addIssue({
        code: "custom", path: ["summary"],
        message: `Published summaries must be ${SUMMARY_MIN}-${SUMMARY_MAX} characters (currently ${length}); aim for 50-200.`,
      });
    }
  }),
});

const roadmap = defineCollection({
  loader: file("./src/content/roadmap.json"),
  schema: z.object({
    number: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).refine((id) => id !== "completed", "Reserved roadmap route."),
    title: z.string().min(1),
    summary: z.string().min(1),
    description: z.string().min(1),
    workflow: z.enum(["Backlog", "In progress", "Done", "Closed"]),
    closedReason: z.enum(["Not planned"]).optional(),
    availability: z.enum(["Not yet available", "Private preview", "Public preview", "GA"]),
    rationale: z.string().min(1),
    provisional: z.boolean().default(true),
    draft: z.boolean().default(false),
    completedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((date) =>
      !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date, "Invalid completion date.").optional(),
    publicLink: z.url({ protocol: /^https$/ }).optional(),
    relatedItem: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
    estimatedQuarter: z.string().regex(/^20\d{2}-Q[1-4]$/).optional(),
  }).superRefine((item, context) => {
    // Closed records are withdrawn history: they must stay unpublished and say why they closed.
    if (item.workflow === "Closed" && !item.draft) {
      context.addIssue({ code: "custom", path: ["draft"], message: "Closed roadmap items must be withdrawn drafts." });
    }
    if ((item.workflow === "Closed") !== (item.closedReason !== undefined)) {
      context.addIssue({ code: "custom", path: ["closedReason"], message: "closedReason is required for, and only allowed on, Closed items." });
    }
  }),
});

const releaseNotes = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/release-notes" }),
  schema: z.object({
    title: z.string().trim().min(1),
    summary: z.string().trim().min(1),
    periodStart: z.iso.date(),
    date: z.iso.date(),
    availability: z.enum(["Private preview", "Public preview", "GA"]),
    draft: z.boolean().default(true),
  }).refine((note) => note.periodStart <= note.date, "Release period must end on or after it starts."),
});

export const collections = { posts, roadmap, releaseNotes };
