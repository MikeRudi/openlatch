# Lumos for Astro

This is **Lumos for Astro**, an Astro component framework styled with plain CSS
and custom properties. Do not apply conventions from **Lumos for Webflow**.
Project conventions live in `LUMOS.md` and `.agents/skills/`.

For Stacki designer compatibility and the workflow learned from the user's
training videos, read `docs/stacki-workflow.md` before changing pages,
components, styles, or shared content.

## Michael's workflow

Adapted from `C:/Users/miker/OneDrive/Desktop/github repos/mharris-webflow/AGENTS.md`.

- Michael alone publishes to Vercel through Stacki. Keep all work local. Never publish, deploy, or push changes to Vercel, including through a Git push.
- Michael builds the site in Stacki. Make only the changes he requests and preserve his existing layout, content, component bindings, and animation hooks.
- Prefer file edits and background tools. Ask before taking over his mouse, keyboard, or foreground app, wait for his go-ahead, and tell him when control is released.
- Keep this site self-contained. Reference code from other projects is a starting point to copy and adapt, never a live runtime dependency.
- Keep code simple, with small named functions called from a clear site initializer. Group editable motion controls at the top of each behavior; use separate attributes for behavior hooks.
- Prefer existing Lumos components and typography/spacing tokens. Mobile includes tablet; use this project's actual component breakpoints rather than Webflow's numbers. Keep one responsive component instead of separate desktop/mobile copies.
- Start new GSAP motion with Michael's preferred `power1.in` ease unless the requested behavior calls for another. Preserve specifically chosen existing eases.
- Test a new behavior when first adding it. For routine refinements, save promptly and let Michael judge the change; avoid repeated browser sessions or new tests unless he requests them or reports a failure. Give an early update when work will take more than two minutes.
- GitHub/CDN loaders, jQuery startup, Webflow class attributes, and Webflow publishing rules are specific to the older project. Here, Astro bundles local scripts and styles and Lumos governs markup.

Lenis lives in `src/scripts/site.js`, loaded by `BaseLayout.astro`. Its controls match Imprint Engine's `lerp: 0.1` and `wheelMultiplier: 0.7`, with native touch scrolling. It uses its own animation clock until GSAP is actually needed; when adding GSAP ScrollTrigger, synchronize the clocks instead of adding a second loop. Stacki design mode uses native scrolling. Pages can opt out through `BaseLayout` with `smoothScroll={false}`; the Meet us page does this so the Cal.com iframe uses native scrolling throughout. Use `data-lenis-prevent` on a region that should handle its own scrolling.

## Stacki feedback

The local `stacki-openlatch` MCP server is configured in Codex for this project, with read-only tools enabled. It runs `C:/Users/miker/Tools/stacki-mcp/dist/cli/stacki.cjs` through Node and pins the absolute OpenLatch project path. Its scope is project configuration and the documented CLI operations; it does not provide a live canvas or current designer selection. Configuration is not proof that the current chat has loaded it: verify tool availability after restarting Codex.

Feedback Pins is installed in `.stacki/apps/feedback-pins/`. Read its `AGENTS.md` before working with comments. Use `node .stacki/apps/feedback-pins/feedback.mjs list --status all --json` to inspect saved feedback and its page/component context; data lives in `.stacki/app-data/feedback-pins.json`. Pins share specific feedback, not a continuous live view of the designer. Do not mark a thread resolved without Michael's confirmation or rewrite another person's comment.

## Development

Start the dev server in background mode:

```
astro dev --background
```

Use `astro dev stop`, `astro dev status`, and `astro dev logs` to manage it.

## Astro documentation

Use the relevant [Astro documentation](https://docs.astro.build) before working
on these areas:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Building

Read [LUMOS.md](LUMOS.md) before adding pages, components, or styles.

## Skills

Task-specific procedures live in `.agents/skills/<name>/SKILL.md`, alongside
any scripts they need.

- `lumos-import-figma` — build pages or variables from a Figma file.
- `lumos-audit-props` — check prop order and tooltip consistency.
- `lumos-scaling-graphic` — build an editable graphic that scales as one piece.
- `lumos-import-webflow` — migrate a Webflow export and connect its CMS.
- `lumos-upgrade-version` — upgrade Lumos without losing customizations.

`.agents/skills/` is the source of truth. Claude Code loads the same skills from
relative symlinks in `.claude/skills/`. For each new skill, add
`.claude/skills/<name>` pointing to `../../.agents/skills/<name>`.

- Codex: use `$lumos-import-figma` or ask for the skill by name. Restart Codex
  if a new skill does not appear.
- Claude Code: use `/lumos-import-figma` or let it load the skill when relevant.
- Other assistants: read `SKILL.md` directly. Instructions are Markdown and
  scripts are Node.
