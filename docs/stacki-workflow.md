# Stacki and Lumos workflow for Open Latch

This project uses Lumos for Astro. Its pages and components should remain straightforward to edit in Stacki after code changes. A visually accurate result is only part of the job: content, variants, slots, and tokens must also remain usable in the designer.

Reviewed on 1 December 2026 against the six Timothy Ricks videos below, the official Stacki documentation, and this project's source files. All six English auto-generated transcripts were read. Video frames and the installed application's behavior were not inspected. Transcripts occasionally misrecognize product names and technical terms. Follow the current project instructions in `AGENTS.md` and `LUMOS.md` when older demonstrations differ.

## How the designer relates to source files

Stacki edits an Astro project directly. The canvas renders the project's development server; the Navigator represents its source structure. Visual edits write back to files, and code edits work on the same files. Coordinate changes so the designer and a coding agent do not overwrite each other's work.

The Settings panel changes component props, classes, attributes, and slots. The Style panel edits CSS selectors and their declarations in a chosen source. These are different operations: changing one component instance's props is different from editing a shared component or class. Opening a component edits its definition and can affect every instance. Layout-owned navigation and footer markup belong to the layout or its components.

Stacki can represent elements, component instances, expressions, loops, conditions, and raw code blocks. Unsupported markup may open in its code editor rather than the visual canvas. Keep ordinary page composition simple; a successful Astro build alone does not establish visual editability. See [how editing works](https://www.stacki.build/docs/how-editing-works/), [the canvas](https://www.stacki.build/docs/canvas/), and [props and settings](https://www.stacki.build/docs/props/).

## Component choices that preserve visual editing

Use open composition for ordinary sections: `Section`, `ContentWrapper`, `Heading`, `Paragraph`, `ButtonWrapper`, and the appropriate media or grid components. This lets the designer select individual elements and change their content and attributes without an oversized list of parent props.

Create a custom component when it owns custom CSS or behavior, or when shared content belongs in a reusable definition. Keep its boundary as small as the concern permits, following `LUMOS.md`. Extend an existing component with a variant when that is the right home for a new look; do not create a parallel card or layout just because its appearance differs.

For instance content that should be editable through Settings, pass explicit props, such as `heading={feature.title}` and `icon={feature.icon}`. In the live build, spreading a whole feature object hid the individual values in an unhelpful attributes expression; changing to explicit props made the intended controls visible. Shared low-level components may still forward `...rest` as the framework requires.

Component prop definitions are also the designer's interface. String unions produce choices, booleans produce toggles, and numbers produce numeric controls. JSDoc supplies descriptions; `@min`, `@max`, and `@int` describe numerical constraints. Keep props in the project's established order and restrict variant-specific props with discriminated unions so unrelated fields do not clutter other variants. Recheck controls when changing these definitions.

Slots support flexible composition without adding an HTML wrapper of their own. Use a named slot when it serves a real editing need. Avoid an unnecessary slot on a fixed internal graphic. The project permits `Fragment` for multiple siblings in a named slot when a real wrapper would alter layout or semantics.

Insertion defaults and shared component content are different. `.stacki/components.json` provides starting props, assets, text, and children for inserting a component. Updating an insertion recipe is not a way to update content across existing instances. Component Canvas previews can show variants and combinations; their presentation settings live separately in `.stacki/component-canvas.json`.

## Layout and styling

Use `ContentWrapper` for content groups rather than recreating its behavior with custom divs and utility stacks. Its alignment variable coordinates text and flex alignment with nested components. In both live builds, replacing an improvised grid or wrapper with the appropriate existing component simplified the structure.

The current `ContentWrapper` supports `stack`, `auto-width`, `columns`, `breakout`, `contain`, `sticky-content`, `sticky-visual`, and `card`. Respect each variant's expected slots and behavior; a breakout layout needs the surrounding section to cooperate. `Heading` defaults its visual variant to its semantic tag; set the variant explicitly when a reusable content component must keep its appearance while its heading level changes.

Styles follow the cascade declared in `src/styles/global.css`: `base`, `patterns`, `components`, then `utilities`. Tokens belong in `base.css`, shared patterns in `patterns.css`, and utility overrides in `utilities.css`. New component CSS belongs in its own global style block under `@layer components`, following the project's naming and unit conventions. Pages carry no CSS under `LUMOS.md`.

Prefer semantic theme tokens to raw colors or direct swatch references when the value should adapt between themes. A theme variable's resolved color depends on where the element sits. The Variables panel groups CSS custom properties using source structure, related names, comments, and theme selectors, so token naming and organization also affect the editing experience. See [variables](https://www.stacki.build/docs/variables/).

The Style panel exposes real CSS and its cascade. A selected selector shows that rule's declarations; the combined view shows winning values. A value can come from another selector, inheritance, a query, or a browser default. Shorthand and logical properties may not appear in the control a designer expects, so inspect the actual source when the displayed control seems inconsistent. See [styling](https://www.stacki.build/docs/styling/) and [selectors](https://www.stacki.build/docs/classes-and-states/).

Read responsive boundaries from the project's components. `Grid.astro` currently uses 30rem, 48rem, and 64rem; its column settings inherit upward. Canvas preview widths are not a substitute for those CSS boundaries. The current documentation describes style contexts sourced from existing queries, whereas older videos show evolving UI. See [breakpoints](https://www.stacki.build/docs/breakpoints/).

## Content and data

Distinguish direct page text, page frontmatter data, shared data, content collections, and external sources. The designer can expose bindings and loops, but storing reusable content in one page's frontmatter can make later editing and reuse less convenient.

When content repeats across pages, choose a shared source and bind every presentation to it. The agency build caught a hero that looked correct but hardcoded a project already stored in a collection. A collection overview and an individual entry template are separate deliverables. Dynamic route previews show one entry while edits affect the template.

The early overview demonstrates JSON data and nested loops; later builds use Astro content collections and entry templates. Choose the appropriate current Astro structure for the task rather than treating every data file as interchangeable. Check collection schema, displayed fields, assets, and routes together when adding content features.

## Current project configuration

The inspected project declares Astro `^7.4.13` and Lumos metadata version `1.0.5`. Its pages are the style-guide homepage, `example-components.astro`, and `404.astro`. No content configuration or content folder was present at review time. `BaseLayout.astro` imports the global stylesheet and renders shared navigation, skip link, main slot, and footer.

| File | Existing designer configuration |
| --- | --- |
| `.stacki/components.json` | Insertion recipes include populated sections, content wrappers, cards, grids, sliders, forms, tabs, and other components. |
| `.stacki/component-canvas.json` | Canvas uses `theme-dark`; buttons split by variant and emphasis, cards have sample image frames, and ContentWrapper previews arrange vertically. |
| `.stacki/styles.json` | Marks pattern and utility stylesheets as locked in the designer. New component styles use a global block with the components layer; page style edits target `global.css`. This UI configuration does not replace the stricter page composition rules in `LUMOS.md`. |
| `.stacki/variables.json` | Hides supporting fluid-scale min/max variables and selection colors from suggestions; their CSS definitions remain present. |
| `.stacki/guide.json` | Grid guides are currently hidden, with automatic columns and stored display settings. |
| `.stacki/audits.json` | Configures token checks for colors, px values, and selected size, spacing, and typography properties. No ignored findings are configured. |
| `.stacki/roles.json` | Defines Admin and Client roles, feature access, and component rules. No real deployment or collaborator setup was established by this inspection. |

## Desktop Stacki and Stacki Studio

The desktop designer works with local project files. Stacki Studio is a separate browser editing setup demonstrated at `/studio`, with collaboration, client restrictions, and publishing. The client demo discusses GitHub sign-in and Cloudflare infrastructure; the later live build mentions additional sign-in options. Treat those as version-dependent examples. Studio is not declared among this project's package dependencies, and it has not been installed or configured during this review.

The videos show evolving AI chat features, mentions, comment pins, recordings, and experimental design exploration. The live build explicitly describes Design Mode as experimental and its changes as previews rather than ordinary saved site changes. Do not assume every demonstrated control exists in the installed release.

The official documentation also describes a [Stacki CLI and MCP server](https://www.stacki.build/docs/stacki-mcp/) for inspecting and planning project configuration changes. No Stacki MCP connection is available in this chat, and none was configured during this work. Filesystem access already permits site development without operating the designer.

## Lessons from the six videos

| Video | Relevant passages and lessons |
| --- | --- |
| [Astro Site in Stacki Live Build](https://www.youtube.com/watch?v=j5m-i717AuQ) | Around 8–14 minutes: explicit props, shared heading defaults, suitable slots, ContentWrapper instead of an improvised grid, and variant previews. Around 18–20 minutes: experimental Design Mode. Around 34–44 minutes: canvas settings, conditional props, animation defects, and token audits. |
| [Updates Lumos for Webflow Astro Chrome Extension and More](https://www.youtube.com/watch?v=agnzHC00dQ4) | Separates Webflow changes from Astro behavior. Explains populated open components, Webflow export cleanup, desktop Git and publish workflows, and Studio collaboration. Do not import Webflow workarounds into this Astro project. |
| [Build An Agency Site in Astro With Me](https://www.youtube.com/watch?v=zRVQFukom_I) | Around 10–26 minutes: variables affect the designer, reuse existing components, review structure after AI generation, and catch hardcoded collection content. Around 32–48 minutes: shared collections, overview versus entry templates, data binding, and empty-state behavior. Later passages demonstrate interactions that need separate functional review. |
| [Build Stacki With Me](https://www.youtube.com/watch?v=P6gAUhJXvCE) | Development of the designer itself. Explains computed styles, inheritance, shorthand limitations, variable expressions, grid repeat versus explicit tracks, and access to raw CSS when a visual control cannot express a value. Bugs and proposed fixes in this recording are historical development observations. |
| [Astro Client Editing](https://www.youtube.com/watch?v=QW3MPDZ4V3c) | Studio collaboration, following another editor, comments, populated insertions, client restrictions, and publishing. Demonstrated hosting estimates are not a current quote or a configured service for Open Latch. |
| [Astro Visual Editor](https://www.youtube.com/watch?v=2lGnLiJlC50) | The basic model: existing Astro components become visual controls, local files remain editable by AI, loops can use nested or external data, and page-local data can move to a shared editable source when needed. |

## Applying this to future changes

Before building, read the existing component APIs and `LUMOS.md`. Choose which content stays directly on the page and which needs a shared source. Compose from the existing framework and add only the custom behavior the design requires.

After a change, review the source structure as well as the appearance: explicit editable props, useful variant choices, sensible slots, shared data bindings, semantic tokens, and responsive behavior. Check interactions separately from visual matching. Run checks appropriate to the code change; visual designer behavior still needs a designer check when it matters.

The user will leave the site untouched while the coding agent works. Report when edits are complete and identify which pages or components are ready to inspect in Stacki. Reading these notes in a future chat restores the project-specific workflow; it is not permanent model training.
