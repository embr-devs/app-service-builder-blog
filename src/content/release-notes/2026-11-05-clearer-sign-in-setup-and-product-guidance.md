---
title: "November 5, 2026: Clearer sign-in setup and product guidance"
summary: "More accurate app sign-in setup for personal Microsoft accounts, plus refreshed product walkthroughs."
periodStart: "2026-11-04"
date: "2026-11-05"
availability: "Private preview"
draft: false
---

This is a small follow-up to our [November 4 release notes](/release-notes/2026-11-04-managed-identity-http-scaling-and-app-setup.html).
App Service Builder remains in **Private Preview for development and test workloads**.

## More accurate sign-in setup for personal Microsoft accounts

During app creation, the Portal now recognizes a personal Microsoft account even
when it is signed in to an Azure directory that account owns. It no longer offers
the organization tenant sign-in preset for that personal account.

This avoids presenting a personal account as a work account. It does not change
an existing app's visitor access rules or remove the separate authentication
configuration options.

Review your app's **Authentication** page to choose the provider and visitor
access rules appropriate for your app. Portal management sign-in and deployed-app
visitor sign-in remain separate.

See <a href="https://builder.appservice.azure.com/docs/guides/authentication/" target="_blank" rel="noopener noreferrer">App authentication<span class="sr-only"> (opens in a new tab)</span></a>.

## Refreshed product walkthroughs

The public landing page has refreshed product stories, app examples, and
frequently asked questions to make the build, deployment, and app-access workflows
easier to understand.

These illustrations explain the product; they are not announcements that every
illustrated integration or planned workflow is available.

## Availability

These changes are included in the Portal version verified in the Production
service ring as of **November 5, 2026, 23:27 UTC**. Regional service versions differ by location;
this update does not imply that every backend change has reached every region.
Production names the service ring, not general availability or support for
production workloads.

The managed identity and HTTP scaling improvements announced on November 4 remain
part of that earlier release. Features outside this update retain their
independently documented availability and preview limitations.

See <a href="https://builder.appservice.azure.com/docs/resources/feature-status/" target="_blank" rel="noopener noreferrer">Feature availability<span class="sr-only"> (opens in a new tab)</span></a>
for supported workflows and preview limitations.
