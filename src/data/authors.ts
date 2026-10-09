export interface Author {
  name: string;
  initials: string;
  role?: string;
  photo?: `/assets/authors/${string}`;
  linkedin?: `https://${string}`;
  github?: `https://${string}`;
}

export const authors = {
  "demo-editor": {
    name: "Demo editorial team",
    initials: "B",
    role: "Sample author",
  },
} as const satisfies Record<string, Author>;

export type AuthorId = keyof typeof authors;
export const isAuthorId = (value: string): value is AuthorId =>
  Object.hasOwn(authors, value);
