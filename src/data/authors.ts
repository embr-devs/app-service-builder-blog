export const authors = {
  "demo-editor": {
    name: "Demo editorial team",
    initials: "B",
    role: "Sample author",
  },
} as const;

export type AuthorId = keyof typeof authors;
export const isAuthorId = (value: string): value is AuthorId =>
  Object.hasOwn(authors, value);
