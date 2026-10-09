---
title: "An honest placeholder is a better link"
summary: "Not every destination is ready on day one. Here's how this blog leaves room for what's next without sending readers to a dead end."
date: 2026-10-03
author: demo-editor
tags: [developer-experience]
demo: true
---

This is an original **demo article** about the choices made in this blog.

An unfinished website often has finished-looking links. A button says
"Documentation," a footer says "Community," and both point to `#`.

They look useful until someone tries them.

## Say what is ready

An article link leads to an article. A topic link leads to a collection. A
destination that has not been supplied is marked **Coming soon** and is not a link.

The distinction is small, but it protects a reader's expectations.

## Make the eventual update small

Rather than scattering temporary destinations through templates, keep resource
links in one configuration file. A pending resource does not have a URL at all.

```ts
{
  id: "documentation",
  label: "Documentation",
  description: "The reference for your next build.",
  status: "pending",
}
```

When the real destination is confirmed, replace the pending entry with a ready
entry and its actual HTTPS address. Every surface using that entry updates together.

## Don't make a private destination look public

A private source repository is not automatically the right destination for a
public GitHub link. A staging documentation site is not automatically the permanent
documentation address.

Those decisions deserve to be explicit. Until then, a clear placeholder is more
useful than a confident guess.
