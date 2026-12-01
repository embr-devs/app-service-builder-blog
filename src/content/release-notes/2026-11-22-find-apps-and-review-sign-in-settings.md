---
title: "Find apps and review sign-in settings"
date: "2026-11-22"
periodStart: "2026-11-18"
availability: "Public preview"
summary: "Find apps across subscriptions, review unsaved sign-in changes, and troubleshoot app creation with clearer errors."
draft: false
---

App Service Builder improves the Portal's app list, authentication editor, and app-creation diagnostics.

App Service Builder remains in **Public Preview for development and test workloads**. See <a href="https://builder.appservice.azure.com/docs/resources/preview/" target="_blank" rel="noopener noreferrer">Preview guidance<span class="sr-only"> (opens in a new tab)</span></a>.

## Find apps across subscriptions

By default, the Portal home page selects **All** subscriptions and resource groups. Uncheck items to narrow the app list, or clear **All** and choose the items you want. Subscription selections are remembered per browser and account.

The list shows apps your account can access. Newly created or deleted apps can take a few seconds to appear or disappear.

See <a href="https://builder.appservice.azure.com/docs/guides/access-and-sign-in/" target="_blank" rel="noopener noreferrer">Access and sign-in<span class="sr-only"> (opens in a new tab)</span></a>.

## Review sign-in and unsaved changes

The **Authentication** page now indicates unsaved changes and asks whether to keep editing or discard them when you navigate away. Review the selected sign-in mode and provider rules before saving. **Optional** sign-in still permits anonymous requests.

For work accounts, where offered, **Quick configure** can require Microsoft Entra sign-in from the current directory. On an existing app, applying it saves immediately, disables GitHub sign-in, and clears narrower identity rules; review your existing access rules before applying it. During app creation, the choice is part of the draft.

See <a href="https://builder.appservice.azure.com/docs/guides/authentication/" target="_blank" rel="noopener noreferrer">Deployed-app authentication<span class="sr-only"> (opens in a new tab)</span></a>.

## Troubleshoot app creation

When app creation fails, the Portal shows the service's error details. `SourceAuthorizationFailed` points to access to the GitHub source, not an Azure sign-in failure. If the Portal cannot confirm whether creation completed, check the app list before retrying.

For Preview Free subscriptions, the creation flow can also flag an app-count limit before submission. The service remains authoritative for the effective allowance.

See <a href="https://builder.appservice.azure.com/docs/troubleshooting/" target="_blank" rel="noopener noreferrer">Troubleshooting<span class="sr-only"> (opens in a new tab)</span></a> and <a href="https://builder.appservice.azure.com/docs/reference/limits/" target="_blank" rel="noopener noreferrer">Quotas and limits<span class="sr-only"> (opens in a new tab)</span></a>.

## Understand Portal diagnostics

The hosted Portal can send selected navigation, operation, and failure events to Microsoft-managed Application Insights. The documented event stream excludes account names, search text, form contents, and application logs. It does not record session videos or screenshots, and its session identifier resets on page reload. This is separate from your app's own monitoring.

See <a href="https://builder.appservice.azure.com/docs/resources/preview/" target="_blank" rel="noopener noreferrer">Portal diagnostics<span class="sr-only"> (opens in a new tab)</span></a>.

## Availability

This note covers selected changes verified in deployed service and Portal artifacts through **November 22, 2026, 21:51 UTC**. Deployment evidence is not a new end-to-end exercise of every feature.

Check <a href="https://builder.appservice.azure.com/docs/resources/feature-status/" target="_blank" rel="noopener noreferrer">Feature availability<span class="sr-only"> (opens in a new tab)</span></a> for current prerequisites and limitations.
