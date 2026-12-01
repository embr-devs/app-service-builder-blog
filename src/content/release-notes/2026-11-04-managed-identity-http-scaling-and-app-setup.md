---
title: "November 4, 2026: Managed identity, HTTP scaling, and easier app setup"
summary: "Connect apps to Azure with managed identities, opt into HTTP autoscaling and scale to zero, and configure app sign-in more easily."
periodStart: "2026-10-28"
date: "2026-11-04"
availability: "Private preview"
draft: false
---

This update brings together changes deployed since our October 28 release notes.
App Service Builder remains in **Private Preview for development and test
workloads**.

## Connect to Azure services with managed identity

You can assign a system-assigned identity, user-assigned identities, or both to
your app. User-assigned-only apps are supported, and the Portal can create a
user-assigned identity during identity setup.

On the app's **Identity** page, save and deploy your identity changes before
expecting the running app to use them. An identity-only update can redeploy
retained build output without rebuilding your source.

Identity assignment does not grant access to a destination service. You still
need the appropriate Azure roles and network access. For a user-assigned identity,
configure its client ID when selecting the credential your application uses.

See <a href="https://builder.appservice.azure.com/docs/guides/managed-identity/" target="_blank" rel="noopener noreferrer">Managed identity<span class="sr-only"> (opens in a new tab)</span></a>.

## Scale with HTTP demand, including scale to zero

HTTP autoscaling is now available alongside CPU- and memory-based scaling.
You can keep a positive minimum of instances running, or opt an image-backed
app into scale to zero by setting its minimum to zero.

Choose **Application > Scaling** in the Portal, set the replica range and scaling
signals, then save the policy. A zero minimum requires HTTP scaling; existing
apps are not automatically opted in.

Scale to zero is best for workloads that tolerate sleeping and restarting.
An idle app can sleep after roughly five to six minutes; the next request waits
for it to start. In-flight requests can be interrupted, and background work or
open streaming connections do not prevent sleep. Keep a positive minimum for
workloads that need to remain running, and keep durable data in external storage.

See <a href="https://builder.appservice.azure.com/docs/guides/scaling/" target="_blank" rel="noopener noreferrer">Scaling<span class="sr-only"> (opens in a new tab)</span></a>.

## Configure visitor sign-in more easily

The redesigned **Authentication** page brings provider setup, access rules,
save status, and **Test sign-in** together. Microsoft Entra sign-in supports
the managed provider or your own application registration using a user-assigned
managed identity. GitHub visitor sign-in remains separate from the GitHub access
used to deploy source.

App creation also includes identity and authentication setup, with a Microsoft
tenant sign-in preset to help configure access for your organization.
Review the selected access rules before deploying; this update does not claim
that tenant sign-in is enabled by default for every new app.

See <a href="https://builder.appservice.azure.com/docs/guides/authentication/" target="_blank" rel="noopener noreferrer">App authentication<span class="sr-only"> (opens in a new tab)</span></a>.

## A smoother GitHub and Portal workflow

- **Keep your GitHub connection:** the Portal can restore your saved connection
  after a reload while retaining an explicit **Change account** option.
- **Find repositories reliably:** repository selection waits for the full
  inventory to load, and GitHub App access can be refreshed without resetting
  your chosen repository and branch.
- **Change creation region without starting over:** your GitHub source and
  template selections are preserved.
- **Review recent notifications:** notification history collects app activity in
  your current Portal session. It is not a durable audit log.
- **Follow current guidance:** documentation pages show their last-updated date,
  with clearer onboarding and troubleshooting guidance.

## Availability and boundaries

These notes cover the Regional and Portal versions verified in the Production
service ring as of **November 4, 2026, 16:20 UTC**. Production is a service ring,
not general availability or support for production workloads.

ZIP-source deployment through the API and a compatible Builder CLI remains
available; Portal ZIP upload is not included. Native deployment on every GitHub
push, Builder-managed Connectors and Triggers, and other features marked
under construction are not announced by this update.

The update also includes runtime-image security maintenance and reliability
improvements. It does not establish that existing customer app versions were
automatically rebuilt or updated.

See <a href="https://builder.appservice.azure.com/docs/resources/feature-status/" target="_blank" rel="noopener noreferrer">Feature availability<span class="sr-only"> (opens in a new tab)</span></a>
for setup requirements and preview limitations.
