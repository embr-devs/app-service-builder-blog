---
title: "October 26-28, 2026: ZIP deployment and Portal updates"
summary: "Deploy local source without a GitHub connection, create apps with an inline fork flow, and find deployment logs and app settings more easily."
periodStart: "2026-10-26"
date: "2026-10-28"
availability: "Private preview"
draft: false
---

## Deploy local source as a ZIP

You can now deploy local source packaged as a ZIP without connecting a GitHub
repository. Use the API or a compatible Builder CLI, with a valid `builder.yaml`
at the root of the ZIP.

ZIP source deployment is not available through the Portal. This update does not
announce a new CLI download or version; use a compatible CLI supplied through
your preview access.

## Portal improvements

- **Create from a template:** fork the template repository inline during app creation.
- **Find your apps:** the app list now shows apps for the environment you are using.
- **Follow a deployment:** select the **Deploying** status to open its steps and logs.
- **Manage an app:** find deletion in the Settings **Danger zone**, along with a link
  to Azure access control (IAM) for managing permissions.

## Fixes and maintenance

Deletion retries now back off when cleanup is temporarily blocked. Deletion
remains pending until cleanup succeeds.

We also refreshed the build and runtime images used by App Service Builder,
including security-related maintenance from upstream runtime images. This is
maintenance for existing runtime families, not an announcement of new
language-version support.

This note does not establish that existing customer deployments have been
automatically updated or that a redeploy is required.

## Availability and limitations

This note covers changes deployed to the Production service ring for
October 26-28, 2026, as of October 28. Production is a service ring, not general availability.
App Service Builder remains in **Private Preview for development and test
workloads**. Existing target-runtime support limitations still apply.

See the <a href="https://builder.appservice.azure.com/docs/" target="_blank" rel="noopener noreferrer">App Service Builder documentation<span class="sr-only"> (opens in a new tab)</span></a>
for usage guidance.
