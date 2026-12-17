# OpenLatch homepage

The [Figma homepage](https://www.figma.com/design/N1lGwmEL01nNjGa3WajfPO/Untitled?node-id=1-579) uses a 1475px desktop frame and a 390px mobile frame. Edit the homepage in `src/pages/index.astro`. The nav, button styles and typography are shared with Meet Us. The homepage alone shows the footer booking button.

## Interactions

- The nav has a white 60% border. Its logo changes to lime on hover and keyboard focus. Below 64rem the hamburger opens Home, Meet us and Docs. Desktop shows the Meet us button. The nav, product section and footer buttons keep their lime borders on hover. The gradient CTA button switches to a dark border and fill together.
- The arrow link and FAQ dividers share `.line-sweep` in `src/styles/patterns.css`. Both draw and clear from left to right. Adjust `--sweep-duration`, `--sweep-ease` and `--arrow-shift` in `base.css`.
- FAQ rows use native disclosures with a shared name. Opening one closes the previous answer. The first answer came from Figma. The other five are draft copy based on the homepage and need client review.
- Home uses Lenis in the browser. Meet Us and the Stacki designer use native scrolling.
- The five risk illustrations render as inline SVGs. Each has a `data-risk-artwork` name and independent `data-risk-part` groups. The folders, documents, coin stacks, locks, cubes and curved path are still.
- The CTA keeps the exported gradients with the grain opacity reduced from 20% to 5%. The SaferSkills strip sits between that section and the homepage footer. Toggle Render on the `home-band` section in Stacki to hide or restore it. The Scan your agent link opens https://saferskills.ai in a new tab.

## Typography

PP Neue Montreal Regular (400). Sizes interpolate between 390 and 1475 viewport widths, using `--type-viewport-min` and `--type-viewport-max`. Values below are CSS pixels at a default 16px root, implemented as rem. Existing classes remain the editing controls.

| Class | Mobile | Desktop | Line height | Tracking |
| --- | ---: | ---: | ---: | ---: |
| H1 | 32 / 2rem | 48 / 3rem | 1.1 | -0.02em |
| H2 | 28 / 1.75rem | 40 / 2.5rem | 1.1 | -0.02em |
| H3 | 24 / 1.5rem | 32 / 2rem | 1.15 | -0.015em |
| H4 | 20 / 1.25rem | 24 / 1.5rem | 1.2 | -0.01em |
| H5 | 18 / 1.125rem | 20 / 1.25rem | 1.2 | -0.01em |
| H6 | 16 / 1rem | 18 / 1.125rem | 1.3 | -0.005em |
| Text large | 16 / 1rem | 18 / 1.125rem | 1.45 | -0.005em |
| Text main | 16 / 1rem | 16 / 1rem | 1.5 | -0.0025em |
| Text small | 14 / 0.875rem | 14 / 0.875rem | 1.45 | 0 |

Geist Mono Regular/Medium is self-hosted for labels and table data, with its SIL Open Font License beside the font files. Mono labels use 12px / 0.75rem, 1.2 line height and 0.04em tracking. Buttons and decision titles use PP Neue Montreal Medium at 14px. Founder roles and advisor names use Medium at 15px.

Secondary paragraphs use #625852 on light surfaces. The coverage introduction uses #736A66. The first two product steps and decision descriptions use white at 70% opacity. The final product step uses solid white.

The team container fits two cards and a space-4 gap. Each card allows 34.2ch for the bio, 10rem for the portrait, and space-4 for the inner gap and each side of padding. At desktop size this gives about 340px for each bio and 572px for each card. Advisor roles use 20.5ch. When the team container is narrower than 58rem, the portraits move above the bios.

## New variables

- `--type-viewport-min: 390` and `--type-viewport-max: 1475`: the supplied frame widths, used by type only. Existing layout spacing keeps its original fluid range.
- `--radius-section: 2rem`: 32px outer panels.
- `--home-surface: #E9E4E0`: muted cards in the design.
- `--home-text-medium: #625852` and `--home-text-subtle: #8F857E`: the two supplied secondary text colors.
- `--mono-family`, `--mono-size: 0.75rem`, `--mono-tracking: 0.04em`: supplied mono typography.
- Homepage-only site-margin minimum is 8px; Meet Us retains its existing site-margin settings.

## Components and variants

The page composes existing Section, ContentWrapper, Grid, Heading, Paragraph, Eyebrow, Img, ButtonWrapper and Button components. Section has homepage surface variants; ContentWrapper has a section-heading variant for the unequal heading/description columns. Eyebrow has mono label and label-tag variants.

Custom components own the smallest custom artwork/layout concerns:

- `TrustedLogos` and `AgentLogos`: responsive original logo arrangements.
- `RiskCard` and `RiskBento`: positioned illustrations and the three-plus-two card layout.
- `ProductStep` and `DecisionCells`: the responsive slab/text composition and decision descriptions.
- `CoverageMatrix`: a semantic eight-column table, horizontally scrollable on mobile, plus static decision records.
- `ControlComparison`: semantic comparison table that becomes labeled rows on mobile.
- `FounderCard` and `TeamBackers`: founder placeholder/photo proportions and investor/advisor arrangements.
- `FaqRow` provides an editable question and answer with a shared accordion group.
- `HomeCtaBackground`: the original Figma artwork with responsive cropping.

## Snapped spacing

No new numbered spacing tokens were added. Ordinary gaps/padding use space-1 through space-8. Larger section dimensions compose those tokens.

- 28.9px logo gap → space-5 (32px desktop), +3.1px.
- 72px matrix inset → space-8 (64px desktop), -8px.
- 120px desktop section padding → 2 × space-8 (128px), +8px.
- 128px content inset → 2 × space-8, exact at desktop maximum.
- 160px dark-section inset → 2.5 × space-8, exact at desktop maximum.
- 88px large stack gap → space-8 (64px desktop), -24px; product rows also use their own space-8 padding.
- 16px card gap → space-3; 24px content gap → space-4; 32px card padding → space-5; 48px logo block padding → space-7.
- Mobile inset uses space-4 (20px minimum); section padding uses 2 × space-5 (56px minimum, snapped from 64px). Existing fluid spacing means the 390px preview is slightly above these minimums.

## Guesses and intentional static states

- H5 and H6 are inferred intermediate styles; the supplied homepage does not define distinct H5/H6 tokens.
- The desktop references and mobile hero, intro, risk cards and CTA styling were retrieved before Figma's Starter-plan tool limit. Remaining mobile details use the full mobile layer dimensions and desktop styles.
- Founder portraits remain the PHOTO placeholders shown in Figma.
- Mobile shows Picus Capital beside the Backed by label. Tablet and desktop show all six logos.
- The coverage table and filter controls remain static.
- Exported SVG artwork is local. Formance, security locks and Cathay use the supplied vector pieces assembled at their source coordinates. No page screenshots are used as implementation artwork.

## Contrast

The muted second half of the large intro and the portrait placeholders keep the original #8F857E. The placeholder labels have low contrast and will be replaced by the portraits.

## Validation and still open

Astro check and production build pass. Desktop and mobile previews were inspected. The coverage table, mobile decision rows and agent logos scroll horizontally inside their own containers. The decision heading stays fixed inside the card.

Review the five draft FAQ answers and the mobile details inferred from the frame dimensions. Links with no supplied destination retain the previously authorized Google placeholder. Coverage filters and illustration motion remain deferred.
