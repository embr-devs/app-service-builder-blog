---
title: "Get started with Azure App Platform and App Service Builder"
summary: "Use the Azure App Platform canvas in the GitHub Copilot app to take a Vite site or a Python chat app from a starter template to Azure."
date: 2026-12-09
author: jordan-selig
tags: [getting-started, tutorials]
featured: false
demo: false
image:
  src: ./media/cover.svg
  alt: "Two app windows, one showing a web page and the other a chat with connected services, sit on the same hosting layer."
---

Writing the first version of an app has never been faster. Getting it onto Azure brings a new set of decisions: where to host the app and, if it uses AI, how to connect its model and tools. The [Azure App Platform](https://github.com/microsoft/azure-dev-tools/blob/main/canvases/azure-app-platform/README.md) effort is designed to make that path shorter. It pairs starter templates that show how Azure services connect with a canvas in the GitHub Copilot app, so you can go from an idea to a running app while seeing the whole system take shape.

Two templates in the [starter catalog](https://github.com/Azure-Samples/azure-app-platform-templates/tree/d62fda8f9f98062eff87d3dbec8ddb236f2c4825) use App Service Builder. Start with Vite if you want to go from source code to a hosted page without a backend. Choose the Python chat starter if you want to see how an Azure-hosted app calls a model and a tool. In this post, we'll walk through both starters, from creating each app in the canvas to running it locally and deploying its web component with Builder. Along the way, you'll see how the canvas, the templates, and Builder work together so you can choose the right starting point for your own app.

## What the canvas does, and where Builder fits

The [Azure App Platform canvas](https://github.com/microsoft/azure-dev-tools/tree/HEAD/canvases/azure-app-platform) brings several Azure services into one development workflow. Its templates cover building blocks such as AI Gateway for model access, Azure Functions for tools, and Azure Container Apps Sandboxes for isolated execution. You don't need all of them to start. Choose a template that illustrates the connection you need, run it in its own Git worktree, and use the App Map to see how its declared components fit together.

[App Service Builder](https://builder.appservice.azure.com/docs/) handles one part of that workflow: it builds and hosts the web component. In both starters, `azure-app.yaml` describes the app's capabilities and connections for the canvas. `builder.yaml` tells Builder what to build and serve. In the Vite starter, Builder serves static files. In the Python starter, it runs an HTTP service. The gateway and tool run separately: deploying the web service doesn't deploy its dependencies.

## Open the canvas and choose a starter

In the GitHub Copilot app, go to **Customize → Plugins** and install or update **Azure App Platform** from the **awesome-copilot** marketplace. To install it from the Copilot CLI, run:

```shell
copilot plugin install azure-app-platform@awesome-copilot
```

Reopen the GitHub Copilot app, start a new chat, and ask it to **open Azure App Platform**. The first gallery download needs Git and network access. From **Home**, choose **Create a new app**, pick the starter, describe what you want to build, and review the plan before creating the worktree.

You'll need an Azure subscription and permission to create or use the resources you choose to deploy. Check [Builder's current region availability](https://builder.appservice.azure.com/docs/resources/regions/) before creating an app.

![The Azure App Platform Build view shows the Vite app running locally, with source tabs for index.html, builder.yaml, and azure-app.yaml.](./media/canvas-build.webp)

*The Azure App Platform canvas in the GitHub Copilot app brings the starter's source and manifests into one view. The workspace name is redacted.*

![Under Observe, the App Map shows a single site component with an App Service Builder target.](./media/vite-app-map.png)

*The App Map identifies the web component and its Builder deployment target.*

## Path 1: Serve a static Vite site

Choose [**App Service Builder: Vite Starter**](https://github.com/Azure-Samples/azure-app-platform-templates/tree/d62fda8f9f98062eff87d3dbec8ddb236f2c4825/templates/app-service-builder-vite). It starts with a single web capability and no gateway or model to connect.

Open the **Run** tab in the canvas and select **Run app**. When the app is running, open the local URL shown in the canvas, then add `/health` to that URL to check that it responds. At this point, the app is running only on your machine; you haven't deployed it to App Service Builder yet.

The Vite build outputs to `dist/`, which Builder serves through the `site` component in `builder.yaml` when you deploy.

![The local Builder Lab page shows a Vite build checklist for type-checking the source, generating dist, and inspecting the output.](./media/vite-running-locally.webp)

*Builder Lab, the app we built from the Vite starter, running locally before deployment.*

To deploy, open the app's **Deploy** tab in the Azure App Platform canvas and select **Deploy web app**. The canvas builds and deploys the web component with App Service Builder, then shows the deployment status and hosted URL. Open that URL and check `/health`.

![The Azure App Platform Deploy tab shows the selected Builder app and the Deploy web app action.](./media/vite-platform-deploy-before.png)

*The Deploy tab gives the Vite app a direct path to App Service Builder.*

![The Azure App Platform canvas shows the completed Vite deployment.](./media/vite-platform-deploy-result.png)

*The canvas reports the deployment result and hosted app details.*

On our deployment, the hosted page loaded and `/health` returned HTTP `200`. Those are two separate checks: the page tells you what visitors see, and `/health` gives you a simple endpoint to verify after a deployment.

## Path 2: Run a chat app with a model and a tool

Choose [**App Service Builder: Agent & AI Gateway**](https://github.com/Azure-Samples/azure-app-platform-templates/tree/d62fda8f9f98062eff87d3dbec8ddb236f2c4825/templates/app-service-builder-ai-gateway). This starter runs a FastAPI web service and uses Microsoft Agent Framework to stream chat responses. The hosted web app uses its managed identity to call Azure AI Gateway for both model and tool requests. The gateway holds the Function key for the Azure Functions skill, so that key stays out of Builder app settings.

In the canvas, use **Connect** to choose an authorized gateway and model that support the Responses API. Then use **Run** to start the app. The canvas's Local Readiness section checks prerequisites such as Azure Functions Core Tools (`func`) and Azurite. Open the URL shown in Run; the starter defaults to `http://127.0.0.1:8080/`. Try the direct text-analysis tool with non-sensitive sample text to check the skill without involving the model.

Open **Deploy** in the Azure App Platform canvas. Deploy the two components separately before connecting them:

- **Deploy skill** uses the Azure Developer CLI (`azd`) to deploy the `text-insights` hosted skill to Azure Functions. For a new environment, choose your subscription and region under **Azure target** and use **Set up skill resources**.
- **Deploy web app** deploys the FastAPI chat app to App Service Builder. It does not redeploy the skill.

![The Deploy tab offers separate actions to deploy the web app, set up skill resources, and deploy the hosted skill.](./media/ai-gateway-deploy.webp)

*The canvas deploys the chat app and its Azure Functions skill separately.*

Once both components are deployed, review and confirm the hosted skill connection in **Deploy**. The canvas configures the web app's managed identity, registers the skill on the gateway as a Model Context Protocol (MCP) tool server, and assigns the **AI Gateway Models User** and **AI Gateway Tools User** roles on that gateway. If you don't have permission to grant those roles, the canvas shows the `az` commands an administrator can run. The canvas then redeploys the configured web app and checks the connection with a tool call.

![The canvas shows that deployment to Azure is in progress.](./media/ai-gateway-deploying.webp)

*The canvas shows progress while the Azure deployment runs.*

When the canvas shows **Connected**, open the hosted URL and ask the chat to analyze a short sample. The chat should call `analyze_text` through the gateway and return metrics such as a word count. If visitor authentication blocks the canvas check with HTTP `401`, keep it enabled and verify the tool call from the hosted app after signing in.

![The hosted agent workspace shows a chat response describing the text-analysis tool.](./media/ai-gateway-hosted-chat.webp)

*The hosted chat describes what the text-analysis tool can do.*

![The deployed chat shows the analyze_text result for a short sample, including 57 characters, nine words, and a one-line summary.](./media/hosted-chat-tool-result.webp)

*In our earlier hosted test, the chat returned text metrics from the hosted skill.*

## Start with the smallest path that proves your idea

If you want to get from code to a hosted URL, start with Vite. It lets you learn the canvas and Builder without needing a gateway or a hosted skill. If your app needs a model and a tool, start with the AI Gateway template to see how those pieces connect to a web app on Azure.

The goal of Azure App Platform is to give you a starting point informed by guidance and recommendations from the Microsoft teams that build these services. Use the template to see how the pieces fit together, then adapt the code and configuration to your app's needs. You don't have to keep every component the starter includes.

App Service Builder is in [preview for development and testing](https://builder.appservice.azure.com/docs/resources/preview/), not production workloads. Connected Azure services can incur their own charges. When you're finished, remove only the test resources you created and no longer need. Deleting the local canvas worktree does not delete Azure resources, and deleting the Builder app does not remove a separately provisioned gateway or skill.

Ready to try it? Pick a starter from the [Azure App Platform template catalog](https://github.com/Azure-Samples/azure-app-platform-templates/tree/d62fda8f9f98062eff87d3dbec8ddb236f2c4825), run it locally, then open **Deploy** in the canvas. See the [App Service Builder documentation](https://builder.appservice.azure.com/docs/) for more on how Builder hosts your web app.
