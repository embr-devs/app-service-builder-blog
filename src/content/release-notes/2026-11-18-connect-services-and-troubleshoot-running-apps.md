---
title: "Connect services and troubleshoot running apps"
date: "2026-11-18"
periodStart: "2026-11-12"
availability: "Public preview"
summary: "Configure managed-identity connections, stream runtime logs, open a Portal console, and recover retained builds. Review the updated idle-scaling behavior."
draft: false
---

App Service Builder adds named service connections and more ways to troubleshoot a running app from the Portal. This update also improves build-output recovery and changes the default scaling behavior.

App Service Builder entered **Public Preview on November 17, 2026**. The current <a href="https://builder.appservice.azure.com/docs/resources/preview/" target="_blank" rel="noopener noreferrer">Preview guidance<span class="sr-only"> (opens in a new tab)</span></a> still limits use to development and test workloads.

## Review the updated idle-scaling behavior

Web components without saved scaling settings now default to **0-1 replicas**. New or changed scaling settings require a minimum of **0**, and HTTP scaling stays enabled. Eligible apps can sleep after about five to six minutes without HTTP requests and wake on the next request.

An existing saved positive minimum remains effective until you save a scaling change; the Portal shows that value read-only. Saving changes sets the minimum to 0. You can still configure the maximum replica count and optional CPU and memory targets, subject to service limits.

Account for cold starts and possible interrupted requests when an app sleeps. Do not rely on continuous background processing or uninterrupted streams. There is currently no customer setting to prevent idle sleep.

See <a href="https://builder.appservice.azure.com/docs/guides/scaling/" target="_blank" rel="noopener noreferrer">Scaling<span class="sr-only"> (opens in a new tab)</span></a>.

## Configure named connections with managed identity

Use **Architecture** to add a named connection, choose an existing destination, and map the settings your app reads at runtime. The documented managed-identity workflows cover **Azure Blob Storage, Foundry inference, and PostgreSQL**, with system-assigned or user-assigned identities.

Assign the identity to the app first, then select it for the connection. Destination permissions remain separate: a saved connection or an Architecture node does not prove that the app can reach or use the service. Deploy the configuration and verify access from your app.

Connection settings are for server-side runtime use, not build inputs or browser-delivered configuration. Expanded connection profiles and protected-credential modes have separate qualification limits; check the guide before using them.

See <a href="https://builder.appservice.azure.com/docs/guides/connect-to-services/" target="_blank" rel="noopener noreferrer">Connect to services<span class="sr-only"> (opens in a new tab)</span></a>.

## Stream logs and open a console in the Portal

Open **Log stream** from the app sidebar to follow stdout and stderr from up to five running instances. Use it for live troubleshooting rather than retained log search. Reconnects can miss or repeat lines, and stopped or sleeping apps have no running instances to stream.

The new **Console** opens an interactive terminal on a running replica. The image must contain `/bin/sh`, and your account needs the app's execution and replica-read permissions. Console does not start or wake an app.

**Console commands run as root.** Treat a session as privileged access to the app and its credentials. Sessions are bounded, stay on the selected replica, and do not automatically reconnect.

See <a href="https://builder.appservice.azure.com/docs/guides/logging-and-monitoring/" target="_blank" rel="noopener noreferrer">Logs and command execution<span class="sr-only"> (opens in a new tab)</span></a>.

## Recover retained build outputs when redeploying

Successful builds now retain their complete output for at least **30 days after build completion**, including builds whose deployment failed or that have never served traffic. The active version and selected successful deployment history can remain protected longer.

Redeployment tries available runtime artifacts and retained build output before rebuilding source. If neither remains for a saved GitHub version, Builder can rebuild its pinned revision and saved configuration into a replacement version, provided source access is still available.

That rebuild is not a byte-identical rollback: dependencies or build tools may have changed. Expired ZIP-source outputs require a new upload, and older builds cannot recover an archive that was never retained.

See <a href="https://builder.appservice.azure.com/docs/guides/deployments/" target="_blank" rel="noopener noreferrer">Deployments and versions<span class="sr-only"> (opens in a new tab)</span></a>.

## Save identity assignments separately from deployment

When adding identities, the **Identity** page now offers **Save only** as well as **Save and deploy**. Save only records the assignment without updating running compute; deploy when you are ready to apply it. Removing an identity requires Save and deploy in the Portal.

For ARM integrations, an identity update saves the assignment; deployment is a separate request. Follow the identity operation to completion, then explicitly deploy when the running app must receive the change. A successful save is not proof of a successful deployment.

See <a href="https://builder.appservice.azure.com/docs/guides/managed-identity/" target="_blank" rel="noopener noreferrer">Managed identity<span class="sr-only"> (opens in a new tab)</span></a>.

## Availability

This note covers selected changes since the November 12 edition, verified against deployed artifacts through **November 18, 2026, 18:06 UTC**. The Portal deployment and the original backend deployments completed their observation periods; same-version backend redeployments are still being observed.

Deployment evidence is not a fresh end-to-end exercise of every feature. These notes do not announce a new CLI package, new regions, or a change to the development/test preview boundary.

Check <a href="https://builder.appservice.azure.com/docs/resources/feature-status/" target="_blank" rel="noopener noreferrer">Feature availability<span class="sr-only"> (opens in a new tab)</span></a> and <a href="https://builder.appservice.azure.com/docs/resources/preview/" target="_blank" rel="noopener noreferrer">Preview guidance<span class="sr-only"> (opens in a new tab)</span></a> for current prerequisites and limitations.
