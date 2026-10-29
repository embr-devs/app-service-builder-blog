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
      href: `https://${string}` | `/${string}`;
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
    status: "ready",
    href: "https://builder.appservice.azure.com/docs/samples/",
  },
  {
    id: "release-notes",
    label: "Release notes",
    description: "What's new and what's changed.",
    status: "ready",
    href: "/release-notes.html",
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
  { id: "github", label: "GitHub", description: "", status: "ready", href: "https://github.com/microsoft/azure-app-service-builder" },
  { id: "privacy", label: "Privacy", description: "", status: "ready", href: "https://privacy.microsoft.com/privacystatement" },
  { id: "terms", label: "Terms of use", description: "", status: "ready", href: "https://www.microsoft.com/en-us/legal/terms-of-use" },
];
