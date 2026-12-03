---
title: "Get started with Azure App Platform and App Service Builder"
summary: "Use the Azure App Platform canvas in the GitHub Copilot app to take a Vite site or a Python chat app from a starter template to Azure."
date: 2026-12-02
author: jordan-selig
tags: [getting-started, tutorials]
featured: false
draft: true
demo: false
image:
  src: ./media/cover.svg
  alt: "Two app windows, one showing a web page and the other a chat with connected services, sit on the same hosting layer."
---

Writing the first version of an app has never been faster. Getting it onto Azure is still where many projects stall: you have to choose a hosting service, connect a model, add tools, and figure out how all of those pieces fit together before anyone can open a URL. The Azure App Platform effort is designed to make that path shorter. It pairs starter templates that show how Azure services connect with a canvas in the GitHub Copilot app, so you can go from an idea to a running app while seeing the whole system take shape.

Two templates in the [starter catalog](https://github.com/Azure-Samples/azure-app-platform-templates/tree/753c2cac360f3edec5c6f30e1c505f2b4b05e77d) use App Service Builder. Start with Vite if you want to go from source code to a hosted page without a backend. Choose the Python chat starter if you want to see how an Azure-hosted app calls a model and a tool. In this post, we'll walk through both starters, from creating each app in the canvas to running it locally and deploying its web component with Builder. Along the way, you'll see how the canvas, the templates, and Builder work together so you can choose the right starting point for your own app.

## What the canvas does, and where Builder fits

The [Azure App Platform canvas](https://github.com/microsoft/azure-dev-tools/tree/azure-app-platform-v0-5-9-db923c4/canvases/azure-app-platform) brings several Azure services into one development workflow. Its templates cover building blocks such as AI Gateway for model access, Azure Functions for tools, and Azure Container Apps Sandboxes for isolated execution. You don't need all of them to start. Choose a template that illustrates the connection you need, run it in its own Git worktree, and use the App Map to see how its declared components fit together.

[App Service Builder](https://builder.appservice.azure.com/docs/) handles one part of that workflow: it builds and hosts the web component. In both starters, `azure-app.yaml` describes the app's capabilities and connections for the canvas. `builder.yaml` tells Builder what to build and serve. In the Vite starter, Builder serves static files. In the Python starter, it runs an HTTP service. The gateway and tool run separately: deploying the web service doesn't deploy its dependencies.

## Open the canvas and choose a starter

In the GitHub Copilot app, go to **Customize → Plugins** and install **Azure App Platform** from the **awesome-copilot** marketplace. If you prefer the Copilot CLI, run:

```shell
copilot plugin install azure-app-platform@awesome-copilot
```

Reopen the GitHub Copilot app, start a new chat, and ask it to **open Azure App Platform**. These steps refer to [canvas v0.5.9](https://github.com/microsoft/azure-dev-tools/releases/tag/azure-app-platform-v0-5-9-db923c4); check the version on Home or the App Map if the screens differ. The first gallery download needs Git and network access. From **Home**, choose **Create a new app**, pick the starter, describe what you want to build, and review the plan before creating the worktree.

You'll need an Azure subscription and permission to create or use the resources you choose to deploy. Check [Builder's current region availability](https://builder.appservice.azure.com/docs/resources/regions/) before creating an app.

![The Azure App Platform Build view shows the Vite app running locally, with source tabs for index.html, builder.yaml, and azure-app.yaml.](./media/canvas-build.webp)

*The Azure App Platform canvas in the GitHub Copilot app brings the starter's source and manifests into one view. The workspace name is redacted.*

## Path 1: Serve a static Vite site

Choose [**App Service Builder: Vite Starter**](https://github.com/Azure-Samples/azure-app-platform-templates/tree/753c2cac360f3edec5c6f30e1c505f2b4b05e77d/templates/app-service-builder-vite). It starts with a single web capability and no gateway or model to connect.

Open **Run** in the canvas, then open the web app. To check the production-shaped output independently, run this from the generated worktree root with Node.js 24 to match the Builder build configuration:

```shell
npm install --ignore-scripts
npm run build
npm test
npm run preview
```

Open `http://localhost:8080/` and check that `/health` responds. The preview server uses the same port as the canvas run, so stop one before starting the other. The build writes to `dist/`; the `site` component in `builder.yaml` tells Builder to serve those files. Node.js is the build toolchain here, not a server the site needs once deployed.

![The local Builder Lab page shows a Vite build checklist for type-checking the source, generating dist, and inspecting the output.](./media/vite-running-locally.webp)

*Builder Lab, the app we built from the Vite starter, running locally before deployment.*

For Azure, use the [Builder portal quickstart](https://builder.appservice.azure.com/docs/quickstarts/portal/) with the generated source root. The GitHub-backed path requires an authorized repository; for local source, see the [ZIP deployment guide](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/). Once the deployment is active, open the hosted page and check `/health` again. A successful local build or a green deployment status alone doesn't tell you what the hosted URL serves.

On our deployment, the hosted page loaded and `/health` returned HTTP `200`. Those are two separate checks: the page tells you what visitors see, and `/health` gives you a simple endpoint to verify after a deployment. If visitor sign-in is enabled, use an authorized account.

## Path 2: Run a chat app with a model and a tool

Choose [**App Service Builder: Agent & AI Gateway**](https://github.com/Azure-Samples/azure-app-platform-templates/tree/753c2cac360f3edec5c6f30e1c505f2b4b05e77d/templates/app-service-builder-ai-gateway). This starter runs a FastAPI web service and uses Microsoft Agent Framework to stream chat responses. Model requests go through Azure AI Gateway. A separate Azure Functions hosted skill exposes `analyze_text` over the Model Context Protocol (MCP), so the app has a tool that can analyze text without making a model call of its own.

In the canvas, use **Connect** to choose an authorized gateway and model that support the Responses API. Then use **Run** to start the app. The canvas's Local Readiness section checks prerequisites such as Azure Functions Core Tools (`func`) and Azurite. Open the URL shown in Run; the starter defaults to `http://127.0.0.1:8080/`. Try the direct text-analysis tool with non-sensitive sample text to check the skill without involving the model.

On Azure, deploy the Functions skill separately and connect it and the gateway to the web app. The template's [app settings](https://github.com/Azure-Samples/azure-app-platform-templates/blob/753c2cac360f3edec5c6f30e1c505f2b4b05e77d/templates/app-service-builder-ai-gateway/config.py) include `AI_GATEWAY_BASE_URL`, `AI_GATEWAY_MODEL`, and `MCP_SKILL_URL`. Use reachable endpoints and authorized credentials, not local `.env` files in source control or a `localhost` tool URL in the deployed app. The generated `builder.yaml` tells Builder to run the web service on port `8080` and probe `/health`.

We left Builder's default Microsoft Entra sign-in enabled for this app. After signing in, I confirmed that the hosted chat responded with our dedicated gateway and successfully called `analyze_text`. When testing your own deployment, check the page, the direct tool, and a chat request that uses the tool. A healthy web process alone doesn't tell you whether the model and the tool are reachable.

![The deployed chat shows the analyze_text result for a short sample, including 57 characters, nine words, and a one-line summary.](./media/hosted-chat-tool-result.webp)

*The deployed chat returns text metrics from the hosted skill.*

## Start with the smallest path that proves your idea

If you're evaluating the trip from code to a hosted URL, start with Vite. It lets you learn the canvas and Builder without also debugging credentials or tool connectivity. If you need a web app that calls a real model and tool, start with the AI Gateway template and treat local startup, web hosting, and live dependency checks as separate milestones.

App Service Builder is in [preview for development and testing](https://builder.appservice.azure.com/docs/resources/preview/), not production workloads. Connected Azure services can incur their own charges. When you're finished, remove only the test resources you created and no longer need. Deleting the local canvas worktree does not delete Azure resources, and deleting the Builder app does not remove a separately provisioned gateway or skill.

Ready to try it? Open the canvas and pick a starter from the [Azure App Platform template catalog](https://github.com/Azure-Samples/azure-app-platform-templates). When the local app works, use the [App Service Builder documentation](https://builder.appservice.azure.com/docs/) to deploy its web component.
