---
title: "Building a PaaS in Four Months, in the Age of Agents"
summary: "How a small team built App Service Builder in about four months by treating AI as the tool, not the engineer, and why engineering judgment matters more than ever."
date: 2026-12-01
author: abdullah-abou-mahmoud
tags: [engineering]
featured: false
draft: false
demo: false
image:
  src: ./media/prompt-code-review.svg
  alt: "A person's prompt flows into an AI-assisted code editor, then the code reaches a review checkmark."
---

The current version of Builder took about four months to build. A very small
team of engineers, PMs, and designers created an end-to-end PaaS for building
and hosting apps. A couple of years ago, I think a project like this would have
taken a team several times our size, and several times as long. So how did we
do it?

Our journey actually started in January, under a different brand name and with
a completely different architecture. Engineering expertise, feedback from the
people around us, and AI helped us fail fast and pivot toward what Builder is
today. Being able to shift gears quickly has always mattered, but AI makes it
more achievable. We can explore an idea, learn from it, and change direction
much faster than before.

But the answer isn't simply "AI." If we had just thrown AI at the problem, we
could probably have put together something sloppy but functional in even less
time. There's a difference between a demo that works and a platform developers
can rely on. Our team treated AI as the tool, not the engineer. That distinction
made all the difference.

## The next step up

I think of agentic development as the most drastic step in a long progression
toward higher-level ways of writing software. With assembly, you worked
directly with registers, memory addresses, and instructions to move data
around. C let you think in variables, types, and functions, while the compiler
handled details like assigning registers and laying out local variables in
memory. You still had to allocate and free dynamically allocated memory
yourself, but you weren't managing every low-level instruction along the way.
C++ gave us more ways to organize programs around objects and manage their
lifetimes, while languages like Java put much of memory management in the hands
of the runtime through garbage collection. Languages like Python removed more
ceremony: "You don't even need to declare your variables' types. And what's a
curly brace?" At least when defining a block.

With each step, we could express more of what we wanted without spelling out
every detail of how the machine should do it. AI takes that progression further:
we can describe the behavior we want in plain language, provide context, and
have an agent work through the implementation. We don't have to type every line
ourselves. But the code doesn't disappear, and neither does our responsibility
for it. The quality of the result depends on the prompt, the context, the model,
and how carefully we check its work. Even with a great prompt, an agent can get
things wrong.

That's what I mean when I say we used AI as a tool, not as the engineer. We
still had to brainstorm, design the architecture, consider scale and security,
and ask what happens when things fail. None of that went away. We used AI to
work through those questions and implement the answers faster, not to skip them.

## Giving agents the right context

One way we made this work was by making our repo easier for agents to
understand. People carry a lot of context in their heads: why a system was
designed a certain way, which patterns the team follows, and what can go wrong
when something changes. An agent starting a task doesn't automatically have
that context.

So we invested in what's often called harness engineering. We added guidance
about how the system fits together, how we write code, and how to build and
test it. We documented patterns for things like logging and error handling, and
created agents and skills to help with planning, implementation, testing, and
review. The goal wasn't to write one giant prompt saying "build it right." It
was to give agents the context and tools to do useful work within our codebase.

## Good code, not just more code

It's very easy to generate thousands of lines of code with AI. It's much harder
to generate thousands of lines of good code. An implementation can look polished
and pass a few tests, yet still have a race condition, miss an important edge
case, or be more complicated than it needs to be.

AI can write unit tests for its own implementation and point to passing results
as proof that everything looks good. Unit tests are useful, but they can also
confirm the same assumptions that shaped the code. Good engineering means going
further: testing how the pieces work together, validating the experience end to
end, and checking real-world and failure scenarios. A green test run doesn't
necessarily mean the problem is solved.

![Four complementary checks around code: unit tests, integration, end-to-end testing, and failure cases.](./media/beyond-unit-tests.svg)

That's why reviewing the work became just as important as producing it. PR
authors and reviewers used code-review skills to challenge changes, often with
fresh context that could surface assumptions made during implementation. We
looked at correctness, security, compatibility, testing, and whether the
complexity was actually necessary. Reviews aren't always right, either; an
engineer still has to evaluate the feedback and make the call.

We recently worked on improving GitHub-triggered deployments. A push can arrive
while a deployment is running, and another may come in before it finishes.
Rather than build a new queue, we stepped back and found a simpler approach that
reuses an existing mechanism to save the latest eligible push until the app is
ready. AI helped us explore and review the options, but it was still on us to
ask whether we were making the problem harder than it needed to be.

## Experience and taste

Our team's breadth of experience mattered just as much as the tools. We're
small, but bring different perspectives and lessons from building and running
other services. That helped us think about what developers actually want from a
hosting platform, which problems are worth solving first, and what will matter
once people start using it. AI can help explore ideas, but it doesn't
automatically have the context we've gained from customers and past experience.
We have to bring that context to it.

That's also where "taste" matters. When it becomes easy to generate many
possible solutions, taste is the judgment to choose the one that best serves the
customer: solving a meaningful problem, making the experience clear, and
avoiding complexity that doesn't help. It comes from technical experience,
customer feedback, and a clear understanding of the product's goals.

That judgment was a big part of our pivot. We could move quickly, but we also
needed to recognize when a different direction was worth taking. Engineers, PMs,
and designers could see ideas take shape sooner, discuss whether they were
headed in the right direction, and get feedback before investing too much in
the wrong approach.

If anything, this way of working makes engineering judgment more important.
When producing code gets faster, it becomes easier to produce the wrong code
faster, too. Someone still needs to understand what's being shipped, challenge
the assumptions, and own the result. The goal isn't to generate the most code.
It's to build the right thing, at a quality people can trust.

AI didn't replace the team that built Builder. It gave us a way to move at a
speed we couldn't have achieved on our own. The thinking, and the
responsibility, was still ours.

And we're just getting started. We have a sea of exciting features planned for
Builder, and we want to make it easy for anyone to go from code to a live app
quickly. We'll keep learning from feedback and building toward that goal.
