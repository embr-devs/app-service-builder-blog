---
title: "A build is not a deployment"
summary: "Source, generated output, and an active app are different things. Understanding the boundaries makes the workflow easier to reason about."
date: 2026-10-07
author: demo-editor
tags: [engineering, developer-experience]
demo: true
image: workflow
---

This is a **demo engineering note**, not an announcement of product availability.

A command returning successfully is a useful signal. It is not always the signal
you are looking for.

An app workflow contains several boundaries: the source you select, the output you
build, and the version you activate for visitors. Each answers a different question.

## Source answers "what are we building?"

A Git revision fixes the inputs. The files, dependency lockfile, and manifest
belong together. Looking at just one of them can miss an important part of the build.

For example, a manifest might point to a subdirectory. The relevant package file
is the one under that source root, not necessarily the one at the repository root.

## Build answers "what did we produce?"

A build transforms source into something that can be served. For this blog, that
means HTML, CSS, JavaScript, and local illustration assets.

```text
source files
     |
     v
static build
     |
     v
HTML + assets
```

Inspecting that directory catches issues that inspecting source alone does not:
a missing image, an unexpected route, or a file that should never have been published.

## Deployment answers "what is active?"

Activating a version is separate from building it. A built artifact can exist
without being the version that visitors receive.

That is why this blog starts with a local preview. It gives us a small, visible
way to inspect the output before adding a cloud deployment to the story.

## Ask the question at the right boundary

When something goes wrong, name the thing you expected:

- Did the selected source include the latest change?
- Did the build generate the expected files?
- Did the preview serve the exact article URL?
- Has an available version actually been activated?

Good boundaries do not make a workflow more complicated. They make it easier
to understand which part needs your attention.
