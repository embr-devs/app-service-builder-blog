export interface Author {
  name: string;
  initials: string;
  role?: string;
  photo?: `/assets/authors/${string}`;
  linkedin?: `https://${string}`;
  github?: `https://${string}`;
}

export const authors = {
  "jordan-selig": {
    name: "Jordan Selig",
    initials: "JS",
    role: "Senior Product Manager, Azure App Service",
    photo: "/assets/authors/jordan-selig.webp",
    linkedin: "https://www.linkedin.com/in/jordan-selig/",
    github: "https://github.com/seligj95",
  },
  "abdullah-abou-mahmoud": {
    name: "Abdullah Abou Mahmoud",
    initials: "AA",
    role: "Software Engineer II",
    photo: "/assets/authors/abdullah-abou-mahmoud.png",
    linkedin: "https://www.linkedin.com/in/amahmoud57",
    github: "https://github.com/amahmoud57",
  },
} as const satisfies Record<string, Author>;

export type AuthorId = keyof typeof authors;
export const isAuthorId = (value: string): value is AuthorId =>
  Object.hasOwn(authors, value);
