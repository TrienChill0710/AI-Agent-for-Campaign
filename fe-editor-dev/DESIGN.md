# Design System Inspired by MakeIt

Last updated: 2026-08-09

## 1. Visual Theme & Atmosphere

MakeIt is a precision-first mockup editor. Aim for a polished creative workstation, not a marketing site.

- White app surfaces, light neutral canvas background
- Pink/magenta primary accent (not blue)
- Inter for primary UI; DM Mono only for shortcuts, numeric, or code-like UI
- Rounded surfaces: 8px / 12px / 16px / 24px / full-pill
- Separation via borders + subtle fills, not dramatic shadows
- Canvas/editor UI prioritizes manipulation clarity over decoration
- Primary actions vivid, secondary restrained, destructive explicit

## 2. Color Palette & Roles

Use repo tokens from `src/styles/tokens.css` as the single source of truth — don't hard-code hex values in component code.

| Role | Token |
|------|-------|
| Page surface | `--background-common-surface` |
| Canvas surface | `--background-common-canvas` |
| Strong text | `--content-neutral-strong` |
| Medium text | `--content-neutral-medium` |
| Light text | `--content-neutral-light` |
| Primary accent | `--background-primary-default`, `--content-primary-default` |
| Primary subtle | `--background-primary-subtle` |
| Success / Info / Warning / Danger | `--{background,content}-{success,info,warning,danger}-default` |
| Disabled content / surface | `--content-others-disable`, `--background-common-disable` |
| Neutral / Primary borders | `--border-neutral-light`, `--border-primary-{default,light}` |

Hover/press variants follow the same naming (`*-hover`, `*-press`) — check tokens.css when a state needs emphasis.

Principles:

- Pink/magenta signals action, selection, or emphasis — keep large surfaces neutral
- Use semantic tokens for success/info/warning/danger; never tint UI with arbitrary hex
- Focus rings use `--border-primary-*` tokens, not custom box-shadow colors

## 3. Typography Rules

### Font Family

- Primary: `Inter`, sans-serif
- Mono: `DM Mono`, sans-serif

### Core type scale

Use the existing typography tokens from `src/styles/tokens.css`.

| Role          | Token                                                           | Notes                                       |
| ------------- | --------------------------------------------------------------- | ------------------------------------------- |
| Micro label   | `--t10-medium`, `--t10-bold`                                    | Tiny metadata only                          |
| Small label   | `--t12-medium`, `--t12-semibold`, `--t12-bold`                  | Field labels, toolbar labels, helper UI     |
| Body small    | `--t14-regular`, `--t14-medium`, `--t14-semibold`               | Forms, descriptions, most app text          |
| Body default  | `--t16-regular`, `--t16-medium`, `--t16-semibold`, `--t16-bold` | Buttons, important values, section controls |
| Section title | `--t18-semibold`, `--t20-semibold`, `--t24-semibold`            | Panel and modal titles                      |
| Large display | `--t30-*`, `--t36-*`, `--t48-*`                                 | Rare marketing or hero moments              |
| Mono caption  | `--t12-regular-mono`                                            | Keyboard, numeric, or technical labels      |

### How to apply typography

Two approved patterns. Pick whichever is shorter at the call site.

1. **`<Text>` primitive** (`src/components/system/Text/`) — bundles font + color + element. Prefer when you control the element.

   ```tsx
   <Text size="14" weight="medium" color="muted">Helper text</Text>
   <Text as="h2" size="24" weight="semibold">Modal title</Text>
   ```

2. **`t{size}-{weight}` utility class** (declared in `src/styles/typography.css`) — apply directly when the element is fixed (e.g. `<label>`, `<Link>`, a third-party component).

   ```tsx
   <label className="t14-medium text-(--content-neutral-strong)">Field</label>
   ```

Anti-patterns to avoid in new code (and migrate when nearby):

- `className="[font:var(--t14-medium)]"` — verbose, predates the utility class
- `className="text-[14px] font-medium leading-[20px]"` — hardcoded pixel values, bypasses the token system

These are enforced by a pre-commit hook (`scripts/check-no-tailwind-arbitrary.mjs`) on newly added or modified lines. If you genuinely need an arbitrary value (e.g. an external brand color), document the exception inline:

```tsx
{/* design-allow-arbitrary: Shopify brand color */}
<button className="bg-[#96bf48]">…</button>
```

### Typography principles

- Most product UI lives in the 12px–16px range
- Use semibold/bold for hierarchy, not oversized text
- Use the built-in letter-spacing tokens; don't hand-tune tracking
- Body copy stays readable and neutral; avoid bold for paragraphs

## 4. Component Stylings

Use shared primitives in `src/components/system/` first — token mapping lives in each component's CSS module, not in product code.

### Buttons

| Variant | Use | Key tokens |
|---------|-----|------------|
| Primary Fill | Brand actions | `--background-primary-{default,hover,press}`, `--content-on-subtle-action-primary` |
| Neutral Fill | Strong non-brand | `--background-neutral-strong`, `--content-others-inverse` |
| Outline | Secondary | `--border-primary-light` + `--content-primary-default`, or neutral border + neutral text |
| Ghost | Inline / low-emphasis | Text-first, minimal weight |

Radius: `var(--radius-{8,12,16})` for small/medium/large. Disabled: `--background-common-disable` + `--content-others-disable`.

### Icon Buttons

- Circular (`var(--radius-9999)`), neutral hover fill, primary focus ring
- Every icon-only control needs `aria-label` / `aria-labelledby` / mapped tooltip

### Inputs

- Use system components: `TextField`, `TextArea`, `SearchField`, `Select`, `Slider`, `Checkbox`, `RadioGroup`, `DateField`, `DatePicker`, `TimeField`
- Labels usually visible; placeholders are not labels
- Error / description / required come from the component API
- `Select` / `Slider` need explicit `label` or `aria-label`

### Cards & Panels

- White surface, subtle border separation; avoid card styles that look like a separate product
- Editor side panels: rounded containers, compact rhythm
- Browsing cards may use larger radii + soft hover, but stay in the token language

### Canvas Controls

- Denser than standard product UI; neutral fills + primary selected states
- Keep artwork/mockup visually dominant

### System Component API Extensions

**Text** — now accepts optional `id` prop for accessible associations:
```tsx
<Text id="section-title" size="18" weight="semibold">Settings</Text>
<div aria-labelledby="section-title">...</div>
```
Use `id` when the text serves as a label for form controls or regions via `aria-labelledby` / `aria-describedby`.

**RadioGroup** — `orientation="horizontal"` lays options in a row and wraps them when they
overflow. Override the default 16px gap by setting `--radio-group-gap` in a CSS module class:

```css
/* MyFeature.module.css */
.chips {
  --radio-group-gap: var(--padding-and-gap-8);
}
```

```tsx
<RadioGroup orientation='horizontal' className={styles.chips}>
  <Radio value='a'>Option A</Radio>
  <Radio value='b'>Option B</Radio>
</RadioGroup>
```
Useful for dense layouts where the default 16px gap is too wide. Without override, horizontal uses the default gap.

## 5. Layout

Spacing tokens used in practice: 4 / 6 / 8 / 10 / 12 / 16 / 20 / 24 / 32 px.

- Product UI should feel organized, not sparse; related controls form clear groups with consistent spacing
- Editor UI favors alignment and scannability over decorative asymmetry; don't nest bordered cards without reason
- Keep canvas visually centered and stable during mode changes
- Don't unmount layout-critical elements just to hide them if it shifts the canvas
- Side panels: labels, values, controls line up cleanly

## 6. Depth & Elevation

| Level | Treatment | Use |
|-------|-----------|-----|
| Flat | Token border only, no shadow | Most panels, forms, inline controls |
| Subtle Lift | Light shadow / elevation token | Floating tool groups, menus, small popovers |
| Overlay | Border + elevation token + contrast | Dialogs, dropdowns, context menus |

Separation comes from border + radius + background contrast first; shadows are used sparingly.

### Z-index scale

Use the Tailwind `z-*` utilities following this scale. Never introduce arbitrary z-index values.

| z-index | Tailwind class | Layer | Examples |
|---------|---------------|-------|---------|
| 10 | `z-10` | Floating toolbars | `FloatingToolbarShell`, `ArtworkSelectionToolbar` |
| 20 | `z-20` | Side panels, property panels | `PropertyPanelShell`, editor side panels |
| 50 | `z-50` | Dropdowns, popovers, menus | `ObjectMoreMenu`, `FilterDropdown`, `SearchBar` dropdowns |
| 100 | `z-100` | Modals, dialogs, info overlays | `Dialog` overlay (`Dialog.module.css`), `InfoBubble` |
| 1100 | `z-1100` | Canvas overlays | `ArtworkCanvasOverlays` (selection handles) |
| 2000 | `z-2000` | Full-screen drag overlays | `CanvasDragOverlay` |

Rules:
- Toolbars must always sit **below** panels and modals
- Dropdowns/popovers inside a toolbar still use `z-50` — they stack within the toolbar's context
- When adding a new layer, pick the **existing** tier that matches its role; do not invent intermediate values

## 7. Do's and Don'ts

### Do

- Use `src/components/system/` before creating a new reusable primitive
- Reuse the repo token system for color, type, spacing, radius, and focus states
- For text styling use `<Text>` from `system/Text/` or the `t{size}-{weight}` utility class — not arbitrary `font:var(<token>)` brackets or hardcoded `text-[Npx]`
- Keep primary actions vivid and secondary actions restrained
- Give every interactive control an accessible name
- Use Inter consistently across product UI
- Preserve shipped behavior if a new style idea conflicts with established UI patterns
- Keep canvas overlays function-first and low-noise

### Don't

- Do not hard-code random hex values when a token already exists
- Do not hand-roll text styling with `text-[Npx] font-X leading-[Npx]` — use `<Text>` or the `t{size}-{weight}` utility instead
- Do not rely on fallback accessible names in wrappers as the normal pattern
- Do not introduce a second accent color family for ordinary UI
- Do not build parallel one-off button, input, or panel systems beside `src/components/system/`
- Do not use decorative layout changes that make transform/canvas interactions harder to read
- Do not add unnecessary shadows, gradients, or glossy effects
- Do not treat editor overlays like marketing cards

## 8. Responsive Behavior

- Desktop-first for editor workflows; browsing/library surfaces collapse more naturally across widths
- Panels and dialogs compress spacing before adding visual clutter
- Toolbars collapse to icon-first when text doesn't fit; horizontal carousels/strips/pill rows scroll instead of wrapping awkwardly
- Canvas layouts preserve editing clarity over information density
- Small icon controls OK on desktop; on touch, targets grow before labels disappear

## 9. Example Prompts

- "Editor side panel: white surface, subtle neutral border, 16–24px spacing, 12px medium labels, 14px body, pink primary actions only where emphasis is needed."
- "Modal: white rounded surface, 24px semibold title, 14px medium body, outline secondary action, pink primary confirmation."

When in doubt, match neighboring shipped UI rather than inventing a new visual dialect.

## 10. Repo Workflow

- Read this file before any UI, design-system, styling, or accessibility review task
- Run `pnpm design:check` for lightweight automated checks on explicit naming rules
- Use `/review-ui <file-or-pattern>` for repo-specific UI review against this document
- If this file conflicts with shipped UI, preserve shipped behavior unless the task explicitly asks for normalization or refresh

## 11. Exceptions

- Canvas content, transform handles, print-area overlays, and warp/perspective controls can deviate from standard panel spacing when fidelity or manipulation clarity requires it
- Legacy UI may remain until a task explicitly migrates it
- Temporary deviations are acceptable when landing a feature quickly, but they should be called out in review and cleaned up later if they become reusable patterns
