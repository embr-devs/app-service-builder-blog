---
title: "November 12, 2026: Find settings faster and follow deployment history"
summary: "Search within an app, explore versions and older deployment history, and take a shorter path through app creation."
periodStart: "2026-11-05"
date: "2026-11-12"
availability: "Private preview"
draft: false
---

App Service Builder's latest Portal update makes it easier to find settings, understand which version is serving, and create an app with the defaults you want.

App Service Builder remains **Preview for development and test workloads**. This update does not change that boundary.

## Find pages and settings within your app

Open an app and use **Search this app**, or press **Ctrl+K** (**Cmd+K** on macOS), to find a page or setting by name. Choose a result to open the relevant page or section.

Search covers the current app's page and setting labels. It helps you navigate; it does not search variable values, log content, or application records.

See the <a href="https://builder.appservice.azure.com/docs/quickstarts/portal/" target="_blank" rel="noopener noreferrer">Portal quickstart<span class="sr-only"> (opens in a new tab)</span></a>.

## See versions and deployment history together

The **Versions** page brings version information and deployment history into one place. See whether a version is currently deployed, was deployed previously, or has never been deployed, alongside its latest deployment result.

Open a version for its deployment history, component build logs, and saved configuration. The deployment currently serving traffic is marked **Active**, so a newer failed or pending attempt is not mistaken for the running version.

Use **Load older** to retrieve more history, and narrow the loaded versions with text search or the **Latest deployment status** filter. Loading older records does not extend build-output retention.

See <a href="https://builder.appservice.azure.com/docs/guides/deployments/" target="_blank" rel="noopener noreferrer">Deployments and versions<span class="sr-only"> (opens in a new tab)</span></a>.

## Create with fewer optional steps

Once your GitHub source is connected and the required app details are valid, you can go directly to **Review** when the defaults meet your needs. You can still visit **Authentication** and **App details** to change them. Review the authentication summary before selecting **Create and deploy**.

Managed identity is configured after Portal app creation, on the app's **Identity** page. The refreshed page brings system-assigned identity and attached user-assigned identities together. Select **Save and deploy** to apply your changes; granting access to a destination Azure service remains a separate step.

See the <a href="https://builder.appservice.azure.com/docs/quickstarts/portal/" target="_blank" rel="noopener noreferrer">Portal quickstart<span class="sr-only"> (opens in a new tab)</span></a> and <a href="https://builder.appservice.azure.com/docs/guides/managed-identity/" target="_blank" rel="noopener noreferrer">Managed identity<span class="sr-only"> (opens in a new tab)</span></a>.

## Documentation for people and coding agents

The documentation now includes readable Markdown alongside the web pages. Coding agents can use the <a href="https://builder.appservice.azure.com/docs/llms.txt" target="_blank" rel="noopener noreferrer">documentation index<span class="sr-only"> (opens in a new tab)</span></a> and <a href="https://builder.appservice.azure.com/docs/quickstarts/agents-start-here/" target="_blank" rel="noopener noreferrer">Agents start here<span class="sr-only"> (opens in a new tab)</span></a> to find the same guides and preview limitations.

## Availability

This note covers updates since the November 5 edition, verified against deployed artifacts through **November 12, 2026, 15:49 UTC**. The updated Portal deployment has completed; its managed-validation observation period is still in progress. Backend versions differ by location, so the Portal update does not mean every service change is available everywhere.

Use the current <a href="https://builder.appservice.azure.com/docs/resources/feature-status/" target="_blank" rel="noopener noreferrer">Feature availability<span class="sr-only"> (opens in a new tab)</span></a> and <a href="https://builder.appservice.azure.com/docs/resources/preview/" target="_blank" rel="noopener noreferrer">Preview guidance<span class="sr-only"> (opens in a new tab)</span></a> for supported workflows and limitations. These notes do not announce new regions, general availability, or support for production workloads.
