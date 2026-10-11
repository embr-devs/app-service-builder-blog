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
    status: "ready",
    href: "https://builder.appservice.azure.com/docs/",
  },
  {
    id: "samples",
    label: "Sample apps",
    description: "Small starting points. Real possibilities.",
    status: "pending",
  },
];

export const productLink: ResourceLink = {
  id: "builder",
  label: "Open Builder",
  description: "Start your next app.",
  status: "ready",
  href: "https://builder.appservice.azure.com",
};

export const footerLinks: readonly ResourceLink[] = [
  { id: "github", label: "GitHub", description: "", status: "pending" },
  { id: "privacy", label: "Privacy", description: "", status: "pending" },
  { id: "terms", label: "Terms", description: "", status: "pending" },
];
