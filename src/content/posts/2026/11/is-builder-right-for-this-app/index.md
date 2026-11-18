---
title: "Is Builder right for this app? Build it, try it, find your fit"
summary: "Bring an idea, an existing app, or your coding agent. Explore Builder's code-to-app workflow, choose a starting path, and learn what would make it a longer-term home for your apps."
date: 2026-11-18
author: jordan-selig
tags: [getting-started, engineering]
featured: false
draft: false
demo: false
image:
  src: ./media/cover.svg
  alt: "A requirements checklist feeds a fork with two distinct hosting windows, emphasizing a deliberate choice rather than a universal winner."
---

You have an idea, a repository, or a coding-agent session that is turning into
something worth sharing. The next step should feel like part of building the
app: describe how it runs, deploy it, open it, and keep improving it.

That is the workflow to explore with App Service Builder. With
[Builder now launched in public preview](/posts/introducing-app-service-builder.html),
this is a great time to bring a real app and find out how the experience fits
the way you build.

Think beyond the first successful deployment. Could this become the home for
your next internal tool, web experience, or AI-powered app? Evaluate the
development loop now so you have practical evidence for a longer-term decision,
including when Builder reaches general availability.

You do not need to start over to find out. Bring an app you already have and
answer two questions: **what can I test on Builder now, and what would I need
before moving the whole app?** A missing capability can be something to track,
not a reason to stop exploring. If something is missing that would make your
app work on Builder, [submit a feature request](https://github.com/microsoft/azure-app-service-builder/issues/new?template=02-feature-request.yml)
and tell us what you need and why it matters.

**For now, host only development and test workloads on Builder; the service is
in preview and has no financially backed SLA.** See the
[current guidance](https://builder.appservice.azure.com/docs/resources/preview/).

## Start with the app you already have

Open the repository and sketch the app in five rows. You can do this yourself
or ask your coding agent to inspect it. Record the actual requirements, not
everything the current hosting service happens to offer.

| Look at | Record for your app | What that tells you |
| --- | --- | --- |
| What gets deployed | Static browser files, one HTTP server, both, or several independently running services | Builder currently supports one static output and one public compute output per app; a larger system may need a component-by-component assessment |
| What runs on the server | Framework, runtime version, startup command and health endpoint | Compare with the [runtime reference](https://builder.appservice.azure.com/docs/reference/runtimes/); a successful local build alone does not establish target support |
| Where the data lives | Database, object storage, model endpoint, and any local files the app expects to keep | Durable data needs an appropriate external store; check the app's assumptions about process-local storage |
| How access works | Visitor sign-in, service identity, destination permissions and network path | Check each separately; signing a user into the app does not grant the server access to a database |
| What the first test really needs | A branded domain, private-only dependencies, release controls, or just a working app URL | Separate requirements for today's experiment from requirements for a future full move |

A custom domain may matter for the final app but be unnecessary for testing its
build, routes and sign-in. A private-only database is different: you cannot
prove that app's real data path until a supported network route exists.
You might still learn from an approved test-data version, as long as you record
that the real dependency has not been qualified.

## Building with an agent? Bring that workflow with you

If you are building alongside an AI coding agent, Builder gives you documented
ways to extend that conversation from application code into hosting.
The [Builder agent skill](https://builder.appservice.azure.com/docs/quickstarts/agent-skills/)
helps an agent inspect your repository, prepare `builder.yaml`, work through
deployment with Builder CLI, and investigate failures. The optional plugin
supports GitHub Copilot CLI; other compatible agents can use the standalone
skill or the [agent-readable docs](https://builder.appservice.azure.com/docs/quickstarts/agents-start-here/).

The manifest is the shared contract. It describes build output, startup, ports
and health checks in a file that both you and your agent can inspect.
Instead of treating deployment as a separate mystery, ask the agent to explain
what your app needs and propose the smallest suitable configuration.

Here is a read-only starting prompt, adapted from the documented workflow:

```text
Assess this app for App Service Builder using
https://builder.appservice.azure.com/docs/quickstarts/agents-start-here/
Inspect the app and any builder.yaml. Explain its runtime, build output,
startup and health requirements. Propose the smallest changes needed.
Do not edit files, install tools, run builds or deploy until I approve.
```

Prefer a visual workspace? The
[Builder canvas](https://builder.appservice.azure.com/docs/resources/copilot-canvas/)
works alongside Copilot chat in a compatible canvas-enabled host. It supports
reviewing a local app and separately approved GitHub or ZIP deployment.
The canvas and agent plugin are separate installations; choose the experience
that fits your tools.

Agent-first does not mean handing over the decisions. Review the proposed
changes, approve the intended target, and check the running result.
The interesting test is the whole loop: can you and your agent make a change,
understand what deployed, and use the result to decide what to do next?

## Find your starting path

Builder's [app model](https://builder.appservice.azure.com/docs/reference/runtimes/)
covers a static site, an HTTP application, or a supported frontend-plus-backend
combination. The current [output limit](https://builder.appservice.azure.com/docs/reference/limits/)
is one static output and one public compute output per app.

Use your inventory to choose an outcome: test the whole app, test a useful
slice, or track the requirements that need to land before testing is meaningful.
Using an agent can help with any of those paths; it is not itself a fit gate.

![Decision flow: start with a static site or HTTP app; assess other app shapes separately. If the app's must-have requirements work on the current target, test the whole app. If not, decide whether a safe test slice is useful: test that slice if yes, or track the missing requirements and retest later if no.](./media/builder-fit-flow.svg)

In text: if your static/HTTP app's runtime, data access and required behavior
fit the current target, test it end to end. If a must-have is missing, choose
a safe test slice only when it will answer a useful question. Otherwise track
the gap and revisit it. An app with a different execution model needs a separate
architecture assessment, not an automatic rewrite.

## Work through a real fit decision

Here is how that changes the recommendation for three illustrative apps. These
are requirement sets, not customer deployments or compatibility guarantees.

**Already running an Azure Static Web Apps app? Builder could be a future home
for it.** You do not have to build something new to start evaluating that fit.
Use your existing repository for a separate Builder trial while the current app
keeps serving, and find out which parts work as they are and which need changes.

| App and requirements | Useful next step | What still needs proving |
| --- | --- | --- |
| An Azure Static Web Apps frontend that calls a separately hosted API | Try the frontend on Builder without moving the API. Check its build output, direct routes, API origin rules and visitor sign-in | The browser must still reach and be authorized by that API; moving the frontend does not move its backend |
| An agent-built frontend plus one HTTP API using an approved, reachable test database | Test the complete app shape: one user journey from the browser through the API to test data, then a second code change | Runtime activation, app identity, database permissions and persistence across an authorized redeployment |
| A web app whose real database is private-only and whose launch needs a custom domain | If useful, evaluate its UI/build loop against approved fixtures or a separate permitted test dependency; track the domain and network requirements for a fuller evaluation | This does not qualify the real database path, final domain or release process; do not weaken the existing network policy |

For the first app, note the [browser-connection boundary](https://builder.appservice.azure.com/docs/guides/networking/#browser-connections):
an external API must allow the new origin and enforce its own authentication.
For the second, the [service-access checklist](https://builder.appservice.azure.com/docs/guides/connect-to-services/)
helps separate endpoint settings, identity, grants and reachability.

For the Static Web Apps trial, also inventory `staticwebapp.config.json`,
including rewrites and navigation fallback, plus any `/.auth/*` calls and role
assumptions. Builder does not import that configuration or carry over SWA
roles. If the app uses managed Functions, those are not automatically a Builder
HTTP backend: keeping an external API or adapting it is application work.
The [Static Web Apps evaluation guide](https://builder.appservice.azure.com/docs/guides/evaluate-static-web-apps/)
walks through those checks. Keep your SWA resource, workflow and DNS in place,
and isolate the trial so evaluation pushes cannot update the live app.

An app built **with** AI does not have to call an AI model. An app that **uses**
AI still needs an endpoint, access permissions and application code. Builder's
[connection guidance](https://builder.appservice.azure.com/docs/guides/connect-to-services/)
keeps those responsibilities explicit: external databases and model services
are separately owned dependencies, not resources created automatically by
hosting the app. Use test data and account for their separate charges.

Start from an existing [sample application](https://builder.appservice.azure.com/docs/samples/)
if you want to get to the hosting experience sooner. Bringing your own code?
Keep your framework, check its supported runtime and region, and use the
[manifest guide](https://builder.appservice.azure.com/docs/guides/builder-yaml/)
to make the build and startup choices visible.

## Treat roadmap gaps as things to revisit, not permanent verdicts

Builder's current limits are not its long-term ambition.
[Custom domains](/roadmap.html?item=custom-domains#feature-custom-domains),
[outbound VNet integration](/roadmap.html?item=vnet-integration#feature-vnet-integration)
and [private inbound endpoints](/roadmap.html?item=private-endpoint-support#feature-private-endpoint-support)
are on the public roadmap. Those entries currently show planned, not-yet-available
work; they do not carry confirmed delivery dates.

So a missing custom domain need not stop you from testing the application now
at a service-provided URL. If private connectivity is essential to a meaningful
test, record it as a requirement to revisit when the capability is available.
Outbound access to a private dependency and private inbound access to the app
are separate needs: track the one your architecture actually requires.

This is the distinction between **"not the complete home for this app yet"**
and **"nothing useful to evaluate."** Learn about the parts that fit today and
retain a specific checklist for the parts that remain.

For an app that needs those capabilities now, established
[Azure App Service](https://learn.microsoft.com/en-us/azure/app-service/overview)
is a strong option to assess. Its
[outbound VNet integration](https://learn.microsoft.com/en-us/azure/app-service/overview-vnet-integration)
on supported tiers and
[deployment slots](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots)
on Standard, Premium or Isolated plans address requirements that are distinct
from Builder's version/deployment workflow. Private inbound access remains a
separate networking decision.

Likewise, an event-handler-centric app or a multi-service container architecture
may point you toward Functions or Container Apps. The
[Azure service comparison](https://builder.appservice.azure.com/docs/resources/compare-azure-paas/)
is a useful starting map. You do not need to move an existing App Service app
to participate in trying Builder.

## Try the loop, then decide what comes next

Choose one app and one observable outcome. Open the
[Builder Portal](https://builder.appservice.azure.com/), follow the
[CLI quickstart](https://builder.appservice.azure.com/docs/quickstarts/builder-cli/),
or bring the [agent workflow](https://builder.appservice.azure.com/docs/quickstarts/agent-skills/)
into your coding session.

Write down one acceptance check before deploying: for example, "a signed-in
tester can load the direct route and read the expected synthetic record."
After it works, make a second change and repeat the check on the intended
revision. That tests the development loop, not just first-run setup.

Finish with a concrete decision: **continue testing the whole app**, **keep
evaluating a named slice**, or **retest when a named requirement is available**.
Record what passed, what you substituted, and what is still unproven. That is
much more useful than deciding Builder is or is not a fit in the abstract.

That last part makes today's experiment useful beyond launch week.
Revisit the decision as Builder evolves and assess any future production move
against the capabilities, support and terms actually available then.

Bring the app you have been meaning to share. Try the workflow with the tools
you already use. Then tell us what would make Builder the right home for your
next app through the [public feedback repository](https://github.com/microsoft/azure-app-service-builder/issues).
