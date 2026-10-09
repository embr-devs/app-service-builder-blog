export const topics = {
  "getting-started": {
    label: "Getting started",
    description: "Find your footing. Make your first build.",
  },
  engineering: {
    label: "Engineering",
    description: "A closer look at the decisions behind the code.",
  },
  tutorials: {
    label: "Tutorials",
    description: "Follow a pattern, try it yourself, make it yours.",
  },
  "developer-experience": {
    label: "Developer experience",
    description: "Make the everyday parts of building feel better.",
  },
} as const;

export type TopicId = keyof typeof topics;
export const isTopicId = (value: string): value is TopicId =>
  Object.hasOwn(topics, value);

export const topicEntries = Object.keys(topics).filter(isTopicId)
  .map((id) => ({ id, ...topics[id] }));
