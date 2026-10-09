export const site = {
  name: "App Service Builder",
  title: "App Service Builder Blog",
  description:
    "Ideas, engineering notes, and practical guides from the App Service Builder community.",
};

type ResourceLink =
  | { id: string; label: string; description: string; status: "pending" }
  | {
      id: string;
      label: string;
      description: string;
      status: "ready";
      href: `https://${string}`;
    };

export const resources: readonly ResourceLink[] = [
  {
    id: "documentation",
    label: "Documentation",
    description: "The reference for your next build.",
    status: "pending",
  },
  {
    id: "samples",
    label: "Sample apps",
    description: "Small starting points. Real possibilities.",
    status: "pending",
  },
  {
    id: "roadmap",
    label: "Roadmap",
    description: "A look at what's ahead.",
    status: "pending",
  },
  {
    id: "community",
    label: "Community",
    description: "Meet the people behind the builds.",
    status: "pending",
  },
];

export const productLink: ResourceLink = {
  id: "builder",
  label: "Open Builder",
  description: "Start your next app.",
  status: "pending",
};

export const footerLinks: readonly ResourceLink[] = [
  { id: "github", label: "GitHub", description: "", status: "pending" },
  { id: "privacy", label: "Privacy", description: "", status: "pending" },
  { id: "terms", label: "Terms", description: "", status: "pending" },
];
