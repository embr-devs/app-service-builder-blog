---
title: "Start with Azure App Platform: Two Paths on App Service Builder"
summary: "Try two Azure App Platform templates in GitHub Copilot, from a static Vite site to a Python chat app backed by AI Gateway, and see what Builder hosts in each."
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

Getting a page to load on your laptop is one milestone. Getting it onto Azure, then figuring out which other services it needs to work, is a different one. The Azure App Platform effort gives you a place to start with both: templates that show how the pieces fit together and a canvas in GitHub Copilot where you can create, run, and inspect them.

The [starter catalog](https://github.com/Azure-Samples/azure-app-platform-templates/tree/753c2cac360f3edec5c6f30e1c505f2b4b05e77d) includes two templates that use App Service Builder. One builds a static Vite site without a backend; the other runs a Python chat app that calls a model and a tool. Try the first to learn the path from source to hosted page. Try the second when you want to understand what changes once a page depends on live services.

## What the canvas does, and where Builder fits

The [Azure App Platform canvas](https://github.com/microsoft/azure-dev-tools/tree/azure-app-platform-v0-5-9-db923c4/canvases/azure-app-platform) brings several Azure services into one development workflow. Its templates cover building blocks such as AI Gateway for model access, Azure Functions for tools, and Azure Container Apps Sandboxes for isolated execution. You don't need all of them to start. Choose a template that illustrates the connection you need, run it in its own Git worktree, and use the App Map to see how its declared components fit together.

App Service Builder has a narrower job: it builds and hosts the web part. In both starters, `azure-app.yaml` describes the app's capabilities and how they relate in the Azure App Platform canvas. `builder.yaml` tells Builder what to build and serve. In the Vite starter it describes static output; in the Python starter it describes a running HTTP service. Deploying the web component does not create every service the app depends on.

## Open the canvas and choose a starter

In the GitHub Copilot app, go to **Customize → Plugins** and install **Azure App Platform** from the **awesome-copilot** marketplace. If you prefer the Copilot CLI, run:

```shell
copilot plugin install azure-app-platform@awesome-copilot
```

Reopen Copilot, start a new chat, and ask it to **open Azure App Platform**. These steps refer to [canvas v0.5.9](https://github.com/microsoft/azure-dev-tools/releases/tag/azure-app-platform-v0-5-9-db923c4); check the version on Home or the App Map if the screens differ. The first gallery download needs Git and network access. From **Home**, choose **Create a new app**, pick the starter, describe what you want to build, and review the plan before creating the worktree.

**What we tested:** We created both starters from the v0.5.9 canvas, ran them locally, and deployed their web components through Builder in a test subscription. On Azure, we checked the Vite page and its health endpoint, then tested live chat and tool execution in the AI Gateway app.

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

For Azure, use the [Builder portal quickstart](https://builder.appservice.azure.com/docs/quickstarts/portal/) with the generated source root. The GitHub-backed path requires an authorized repository; for local source, see the [ZIP deployment guide](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/). Once the deployment is active, open the hosted page and check `/health` again. A successful local build or a green deployment status alone doesn't tell you what the hosted URL serves.

**What happened in our test:** The site ran locally, and Builder reported a successful deployment. I confirmed the hosted page loaded, and a separate smoke check got HTTP `200` from the hosted `/health` endpoint. If your app requires sign-in, use an authorized account when you check it.

## Path 2: Run a chat app with a model and a tool

Choose [**App Service Builder: Agent & AI Gateway**](https://github.com/Azure-Samples/azure-app-platform-templates/tree/753c2cac360f3edec5c6f30e1c505f2b4b05e77d/templates/app-service-builder-ai-gateway). This starter runs a FastAPI web service and uses Microsoft Agent Framework to stream chat responses. Model requests go through Azure AI Gateway. A separate Azure Functions hosted skill exposes `analyze_text` over the Model Context Protocol (MCP), so the app has a tool that can analyze text without making a model call of its own.

In the canvas, use **Connect** to select an authorized gateway and model, then use **Run** to start the app. Follow Local Readiness for missing prerequisites such as Azure Functions Core Tools (`func`) and Azurite. Open the app at the URL shown in Run; the starter defaults to `http://127.0.0.1:8080/`. If the page loads but chat fails, check the gateway and the hosted skill separately; the template can return `503` from the chat endpoint when either dependency is unavailable. Use non-sensitive text and try the direct text-analysis tool before chat. That separates skill connectivity from the model call.

For Azure, the generated `builder.yaml` tells Builder to run the Python web component on port `8080` and probe `/health`. The gateway and hosted skill still need their own reachable endpoints and appropriate credentials. Use the template's [app settings](https://github.com/Azure-Samples/azure-app-platform-templates/blob/753c2cac360f3edec5c6f30e1c505f2b4b05e77d/templates/app-service-builder-ai-gateway/config.py), such as `AI_GATEWAY_BASE_URL`, `AI_GATEWAY_MODEL`, and `MCP_SKILL_URL`, for the deployed configuration. Don't commit local `.env` files or reuse a `localhost` tool URL in the deployed app. Verify the hosted page, the direct tool, and a live chat response separately. A healthy web process is not proof that its dependencies work.

**What happened in our test:** The web app started locally and its direct text-analysis tool worked. An outdated preview Azure CLI extension blocked the initial **Connect** step. Upgrading to the current official `aigateway` extension let us complete that step. If **Connect** fails before you can select a gateway, check which `aigateway` extension version is installed before changing your app configuration.

We deployed the Azure Functions hosted skill separately and verified it with an authenticated tool call. We then deployed the FastAPI web component through Builder and left the default Microsoft Entra sign-in enabled. After signing in, I confirmed that the hosted chat responded and that it successfully called `analyze_text` using the dedicated gateway. Those checks cover one test deployment, not every gateway or model configuration. If the direct tool works but chat doesn't, check that your gateway exposes the Responses API for the selected model.

## Start with the smallest path that proves your idea

If you're evaluating the trip from code to a hosted URL, start with Vite. It lets you learn the canvas and Builder without also debugging credentials or tool connectivity. If you need a web app that calls a real model and tool, start with the AI Gateway template and treat local startup, web hosting, and live dependency checks as separate milestones.

App Service Builder is a [preview for development and testing](https://builder.appservice.azure.com/docs/resources/preview/), not production workloads. Check the [supported region](https://builder.appservice.azure.com/docs/resources/regions/) before creating an app. Connected Azure services can incur their own charges. When you're finished, remove only the test resources you created and no longer need. Deleting the local canvas worktree does not delete Azure resources, and deleting the Builder app does not remove a separately provisioned gateway or skill.
