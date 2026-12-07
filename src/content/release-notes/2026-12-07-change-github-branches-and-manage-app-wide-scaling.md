---
title: "Change GitHub branches and manage app-wide scaling"
date: "2026-12-07"
periodStart: "2026-11-30"
availability: "Public preview"
summary: "Switch a connected repository's branch in Portal, configure one scaling policy for your app, and read Entra app roles in your application."
draft: false
---

App Service Builder adds same-repository branch switching in the Portal, simplifies scaling to one app-level policy, and forwards supported Microsoft Entra app roles to your application.

App Service Builder remains in **Public Preview for development and test workloads**, without a financially backed SLA. Create customer apps in **West US 2**; this edition does not announce additional customer regions. See <a href="https://builder.appservice.azure.com/docs/resources/preview/" target="_blank" rel="noopener noreferrer">Preview guidance<span class="sr-only"> (opens in a new tab)</span></a> and <a href="https://builder.appservice.azure.com/docs/resources/regions/" target="_blank" rel="noopener noreferrer">available regions<span class="sr-only"> (opens in a new tab)</span></a>.

## Change the tracked branch without replacing your app

For an app connected to GitHub, open **Settings → Source Control**, select **Change branch** beside the current branch, choose another branch in the same repository, and select **Save**.

Saving changes the branch used by future deployments and automatic deployments. It preserves the app's source root and automatic-deployment setting, and does not start a deployment or replace the currently running version. Deploy the intended revision separately and check progress in **Versions**.

You may need to sign in to GitHub again to list branches. Repository access and the Builder GitHub App installation are still required. To use a different repository, create another app.

See <a href="https://builder.appservice.azure.com/docs/guides/source-control/#connect-github-source-1" target="_blank" rel="noopener noreferrer">Connect GitHub source<span class="sr-only"> (opens in a new tab)</span></a>.

## Set one scaling policy for your app

The Portal's **Scaling** page now edits one policy for the app's compute runtime, rather than separate component policies. Turn **Autoscaling On**, adjust **Maximum**, optionally select CPU or memory targets, and select **Save**.

Scaling changes apply independently of version deployment. Static-only apps have no compute runtime and cannot set scaling. Existing preview idle-sleep limits still apply: new or changed policies use minimum zero, and changing the maximum does not keep an app always awake.

ARM integrations should send the flat `properties.scaling` object described in the guide. Older `scaling.components` writes are rejected. Omitting scaling on PUT preserves the policy; sending `"scaling": {}` removes it and restores the platform default.

See <a href="https://builder.appservice.azure.com/docs/guides/scaling/" target="_blank" rel="noopener noreferrer">Scale an app<span class="sr-only"> (opens in a new tab)</span></a> for fields, quotas, and idle-sleep restrictions.

## Read Entra app roles in your application

When visitor sign-in uses **your own Microsoft Entra application**, Builder forwards app roles from the validated browser ID token in `X-MS-CLIENT-PRINCIPAL` and `/.auth/me`. This includes app roles assigned through security groups. Your application can use those role values for its own authorization.

Managed Entra sign-in does not support custom app roles. Builder does not forward group IDs or enforce role values, and this change does not forward bearer-token scopes or roles. Role changes take effect on the next sign-in.

See <a href="https://builder.appservice.azure.com/docs/guides/authentication/#read-the-visitor-identity" target="_blank" rel="noopener noreferrer">Read the visitor identity<span class="sr-only"> (opens in a new tab)</span></a>.

## Availability

This edition covers selected changes verified in Production service-ring and Portal deployment artifacts after **November 30, 2026, 15:32:55 UTC**, through **December 7, 2026, 16:22:23 UTC**. Production names a service ring, not production-workload support. Deployment and source inspection are not a new end-to-end feature test.

This edition does not announce a new CLI release. Check <a href="https://builder.appservice.azure.com/docs/resources/feature-status/" target="_blank" rel="noopener noreferrer">Feature availability<span class="sr-only"> (opens in a new tab)</span></a> for current prerequisites and limitations.
