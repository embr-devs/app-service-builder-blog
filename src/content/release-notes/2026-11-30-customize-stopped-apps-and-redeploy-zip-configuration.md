---
title: "Customize stopped apps and redeploy ZIP configuration"
date: "2026-11-30"
periodStart: "2026-11-22"
availability: "Public preview"
summary: "Set a stopped-app message, apply configuration changes to retained ZIP source, and get clearer Portal status and identity verification."
draft: false
---

App Service Builder adds a customizable stopped-app page and improves configuration updates, app status, and Azure sign-in recovery.

App Service Builder remains in **Public Preview for development and test workloads**, without a financially backed SLA. These updates do not expand the <a href="https://builder.appservice.azure.com/docs/resources/regions/" target="_blank" rel="noopener noreferrer">available regions<span class="sr-only"> (opens in a new tab)</span></a>. See <a href="https://builder.appservice.azure.com/docs/resources/preview/" target="_blank" rel="noopener noreferrer">Preview guidance<span class="sr-only"> (opens in a new tab)</span></a>.

## Customize the page visitors see when an app is stopped

In your app's **Settings**, open **Stopped app page** to enter a plain-text title and message, review the preview, and save. Use **Restore default** to return to the neutral temporarily-unavailable page.

Titles support up to 80 characters and messages up to 500 characters. Custom HTML, links, images, and CSS are not supported. The page still returns **HTTP 403** and does not start the app when a visitor arrives. Start and stop actions remain available through the CLI or ARM API, not Portal action buttons.

See <a href="https://builder.appservice.azure.com/docs/guides/deployments/#stop-and-start-compute" target="_blank" rel="noopener noreferrer">Stop and start compute<span class="sr-only"> (opens in a new tab)</span></a>.

## Apply configuration changes without uploading the active ZIP again

For an app already deployed from a ZIP with a root `builder.yaml`, Builder retains the active version's source ZIP. In the Portal, **Save and deploy** or **Deploy after saving** can use that retained source to apply variable, connection, or managed identity changes without a new upload.

This builds the retained source with the current configuration; saving alone does not change the serving version. When another version becomes active, the previous ZIP is retained for up to 72 hours. An older version's ZIP may already be gone: if you receive `AppVersionSourceUploadRequired`, upload it again.

This does not announce automatic manifest generation or ZIP-only requests without the prepared manifest workflow; those remain qualification-limited.

See <a href="https://builder.appservice.azure.com/docs/guides/deploy-zip-source/#deploy-configuration-changes" target="_blank" rel="noopener noreferrer">ZIP configuration changes<span class="sr-only"> (opens in a new tab)</span></a> and <a href="https://builder.appservice.azure.com/docs/guides/deployments/" target="_blank" rel="noopener noreferrer">Deployments and versions<span class="sr-only"> (opens in a new tab)</span></a>.

## Review fresher app status on the home page

The Portal reads the visible apps' status directly from Azure Resource Manager rather than relying only on delayed inventory data. Use **Refresh** to request updated app and deployment information.

This does not make the inventory instantaneous: newly created or deleted apps can still take a few seconds to appear or disappear.

## Complete Azure identity verification from the Portal

If your management session needs multifactor authentication, the Portal can show **Verify your identity** after sign-in and direct you to Microsoft to verify or register an authentication method.

If an operation is rejected for MFA, select **Verify identity** in the error, complete the pop-up, then retry the operation yourself. Your input is kept; the rejected operation is not automatically replayed. This verifies your Azure management session, not visitors signing in to your app.

See <a href="https://builder.appservice.azure.com/docs/guides/access-and-sign-in/" target="_blank" rel="noopener noreferrer">Access and sign-in<span class="sr-only"> (opens in a new tab)</span></a>.

## Availability

This edition covers selected changes verified in Production service-ring and Portal deployment artifacts after **November 22, 2026, 21:51:49 UTC**, through **November 30, 2026, 15:32:55 UTC**. Production names a service ring, not production-workload support. Deployment and source inspection are not a new end-to-end feature test.

Check <a href="https://builder.appservice.azure.com/docs/resources/feature-status/" target="_blank" rel="noopener noreferrer">Feature availability<span class="sr-only"> (opens in a new tab)</span></a> for current prerequisites and limitations.
