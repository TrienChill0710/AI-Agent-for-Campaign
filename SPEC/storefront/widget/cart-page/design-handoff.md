# Design Handoff — Storefront Cart (`SPEC/storefront/cart-editing/`)

> **Status:** `ready-for-dev` (Design Approved)
> **Owner:** Product Owner (PO)
> **Receiver:** UI/UX Designer & Engineering Team
> **Scope:** Shopify Online Store Cart Page (`/cart`)
> **Design file authority:** Figma — Storefront Settings (`Cart page` tab & In-Cart Personalization Editor)

## 1. Handoff purpose

This handoff gives the UI/UX Designer the product problem, required behavior, states, constraints, and acceptance bar for Storefront Cart personalization editing. It is a product and behavior contract, not a prescribed UX/UI solution.

The Designer owns the solution: information architecture, layout, component composition, visual hierarchy, interaction details, motion, responsive composition, design-system application, Figma files, and the visual prototype. The PO owns whether the resulting solution satisfies this handoff.

## 2. Authorities and source material

The following sources govern the aspects named below:

| Authority | Governs |
|---|---|
| [product-spec.md](product-spec.md) | Feature goal, scope, deliverables, and acceptance criteria |
| [business-rules-and-buyer-flow.md](business-rules-and-buyer-flow.md) | Accepted business rules, buyer flow, validation, state, and edge-case behavior |
| [shopify-cart-feasibility.md](research/shopify-cart-feasibility.md) | Shopify-supported behavior, theme constraints, and feasibility caveats |
| `PRODUCT.md` | Product positioning, users, and product boundaries |
| `DESIGN.md` | Mobile-first principle, live-preview principle, benchmark hierarchy, design-file and prototype authorities |
| Local `HUMAN.md` (Git-ignored local context; not present in shared clones) | Role boundaries and PO/Designer handoff responsibilities; when it is unavailable, the PO/Designer split stated in this handoff stands on its own |
| `DECISIONS.md` and `docs/decisions/0004-prototype-and-design-delivery.md` | Separate handoffs; Figma source and prototype delivery |
| `research/cart-edit-reference.png` | Supporting inspiration only; not an approved solution |

The Business Rules artifact is the binding behavior contract for this handoff. If a visual decision appears to conflict with it, the Designer raises the conflict to the PO rather than silently changing the rule.

## 3. Problem and desired outcomes

Buyers often discover a misspelled name, wrong text, image, clipart, or other personalization choice only after reaching the Cart Page. Sending them back to the Product Page forces them to rebuild a product, increases effort for older buyers, and can cause abandonment.

The design should make these outcomes observable:

1. A buyer can recognize which cart items are editable and open editing from the Cart Page.
2. Existing personalization is restored clearly enough for the buyer to understand what will be changed.
3. The buyer can correct valid Customize Options while seeing a trustworthy preview or an understandable Product Media fallback.
4. Validation, Conditional Logic, Campaign changes, missing uploads, unsaved changes, and network errors are explained at the point of action.
5. A successful Save feels like an edit of the existing item: the buyer remains in the same Cart Page context, sees updated cart information, and can find the edited item again.
6. Seller setup is understandable to a medium-tech Shopify seller and does not claim a placement is active before it has passed validation.

## 4. Actors and terminology

| Actor | Design-relevant need |
|---|---|
| Seller | Configures one Cart editor experience for the store, verifies placement, and understands when a theme needs attention. |
| Buyer | Edits a personalized item from `/cart`; may be a guest and may be an older buyer using a mobile device. |
| PO | Owns product scope and accepts the handoff and resulting design. |
| UI/UX Designer | Owns the UX/UI solution and design-system application. |
| BA | Owns the detailed rules represented by the linked Business Rules artifact. |

Use these terms consistently:

- **Cart Page:** the Shopify `/cart` page. Cart Drawer and Checkout are not supported surfaces for this feature.
- **Eligible MakeIt cart item:** a cart line with a valid MakeIt customization reference, an active Campaign, and safely restorable state.
- **Customize Options:** the buyer-editable personalization choices defined by the Campaign, such as text, Layout, clipart, and image upload.
- **Personalization Preview:** MakeIt-rendered visual output for the current draft.
- **Product Media:** Shopify product media shown after the MakeIt preview in the gallery, and used as the first visual fallback when preview rendering fails.
- **Draft:** buyer changes not yet committed by Save; the existing cart item remains authoritative until Save succeeds.
- **CTA:** the `Edit personalization` control attached to an eligible cart item.
- **Current Campaign:** the seller's latest active Campaign configuration, used when opening and saving the editor.

## 5. Scope and accepted constraints

### In scope

- Store-level Settings for enabling and configuring Cart Page personalization editing.
- Automatic CTA placement on eligible MakeIt cart items across Shopify themes where safe anchors can be detected.
- Seller-configured CSS selector fallback with a relative placement choice: Above, Below, Left, or Right.
- Buyer editing from the Shopify Cart Page using a **Modal** (Desktop & Mobile default) or **Bottom sheet** (Mobile option, as confirmed by PO on 2026-11-08).
- Restored personalization, Live Preview, Product Media fallback, validation, Conditional Logic, uploads, dirty state, Save, Cancel, retry, and recovery states.
- Desktop and mobile behavior, keyboard/focus handling, screen-reader communication, and older-buyer readability.

### Out of scope

- Editing Shopify Variants or Product Bases.
- Any price-affecting Customize Option, price calculation, Cart total calculation, or pricing mechanism. Pricing will be evaluated in a separate Discovery.
- Cart Drawer, Checkout Page, post-checkout editing, or order editing.
- Per-Campaign overrides; settings apply to the whole store.
- Seller-provided JavaScript, arbitrary code execution, or a general Shopify Cart Page redesign.
- Automatic multi-language management, analytics/measurement planning, and production implementation in this repository.

### Accepted constraints

- The feature is off by default. On the Settings UI (`Cart page` tab), the seller turns ON the **`Show Edit Button`** toggle first to expand/open the configuration form (progressive disclosure), configures the layout and placement/selector, and clicks **`Validate`** before saving/publishing the active CTA to the storefront (PO confirmed 2026-11-08).
- MakeIt targets all Shopify themes, but a custom DOM may require manual selector configuration. The UI must communicate this honestly.
- Figma is the design-file authority. Prototype code is not stored in this repository.
- The current MakeIt model has no price-affecting option. Do not introduce a read-only pricing state or any buyer-facing pricing behavior in this design.
- Shopify Cart updates use an ordered update/recovery model; the interface must represent uncertain or retryable states without claiming an atomic cross-system transaction.

## 6. Seller Settings coverage

Design a store-level Settings flow that lets a seller:

1. See that Cart Page editing is disabled by default; turning ON the **`Show Edit Button`** toggle opens the configuration form, while active storefront publishing remains gated until placement validation passes (PO confirmed 2026-11-08).
2. Choose the editor format separately for desktop and mobile (PO confirmed 2026-11-08):
   - Desktop format: **Modal**.
   - Mobile formats: **Modal** (default) and **Bottom sheet**.
3. Configure the buyer-facing CTA text and style, editor title, and Save label.
4. Start from Shopify-theme inheritance for supported styling and explicitly override it when the product supports an override.
5. Use automatic CTA placement when MakeIt can identify a safe cart-item anchor.
6. Configure the manual fallback by entering a CSS selector and selecting Above, Below, Left, or Right relative to the selected anchor.
7. Run validation against the published theme and preview the result before Enable. The interface must show why Enable is unavailable when the selector is missing, ambiguous, mapped outside a cart item, mapped to an ordinary item, or otherwise unsafe.
8. Understand which theme and placement are being checked, what passed, and what needs correction.
9. See a clear `Needs attention` state when a previously enabled selector becomes invalid after a theme change. In that state MakeIt stops showing the CTA; it does not silently move the CTA to another location.

The handoff does not prescribe the Settings page layout, field components, preview composition, or exact copy beyond the required meaning and labels above. The Designer should make the enablement gate and validation result discoverable without turning setup into a developer-only workflow.

## 7. Buyer Cart Page editor coverage

The design must cover the following buyer path:

1. On `/cart`, an eligible MakeIt item exposes a clear `Edit personalization` CTA. Ordinary Shopify items and ineligible MakeIt items do not.
2. Selecting the CTA opens the configured Modal or Bottom sheet (on mobile) without navigating to the Product Page.
3. The editor restores Layout, text, clipart, image upload references, and supported image-manipulation state. Shopify Variant and Product Base remain outside the editor.
4. The Personalization Preview appears first in the preview gallery; Shopify Product Media follows it.
5. While rendering, show `Loading preview` with a loading effect. If rendering fails, show the first Product Media item as visual fallback, explain that the preview is temporarily unavailable, preserve the draft, and allow Save when option data is valid.
6. Customize Option changes run the same validation and Conditional Logic as the Product Page. Invalid fields are identifiable and Save remains unavailable until the draft is valid.
7. If a change hides an option containing data, warn before discarding it. Canceling the warning preserves the data; confirming removes it from the draft only.
8. Save is disabled with no change, enabled only for a valid change, and visibly communicates validation, saving, timeout-checking, success, and failure states.
9. Cancel/Close after changes, browser Back, refresh, or tab close warn before discarding unsaved values where the browser allows it. Cancel preserves the active cart item.
10. On success, the editor closes, the same business item remains in the Cart Page, quantity and cart context are preserved, updated thumbnail/summary/cart information appears, and focus returns to the edited item's CTA when the theme permits it. A full-page reload is a fallback only when the theme cannot apply updated Cart sections safely.
11. For quantity greater than one, communicate that the edit applies to the full quantity. Different personalizations remain separate cart items.
12. Guest buyers can use the flow without customer login. Do not expose implementation identifiers or another cart session's data.

## 8. Required states and edge cases

The Designer must provide a coherent state model, including entry, content, feedback, and exit behavior for each situation below. The exact visual treatment is Designer-owned.

| Situation | Required buyer/seller outcome |
|---|---|
| Feature disabled | No new buyer CTA; seller sees disabled state. An already open valid session may finish Save. |
| Ordinary or ineligible cart item | No Edit CTA; item remains usable through normal Shopify cart controls. |
| Missing/invalid placement | Seller cannot Enable; diagnostic identifies the correction needed. |
| Enabled selector invalidated by theme change | CTA stops showing; seller sees `Needs attention` and must validate a corrected selector. |
| Editor opening | Show a meaningful loading state while session, Campaign, and personalization state are checked. |
| State cannot be safely restored | Do not open an editable session; explain that the item cannot be edited and leave the cart item unchanged. |
| Upload missing or inaccessible | Open the restorable editor, identify the missing asset, require re-upload before Save, and keep the old active image until success. |
| Campaign changed | Keep valid values, mark removed/now-required values, use latest Campaign, and block Save until valid. Never silently replace buyer input with a default. |
| Campaign unpublished/deleted | Hide CTA for new entry; if unpublished while open, block Save and preserve the existing item. |
| Conditional Logic discard | Warn before removing values belonging to newly hidden options; allow Cancel or Confirm. |
| Preview loading | Show `Loading preview` and loading feedback while retaining draft values. |
| Preview failure | Product Media fallback plus clear temporary-unavailability message; Save remains possible when option data is valid. |
| No change | Save disabled; Close does not require a discard warning. |
| Invalid draft | Save disabled; affected option/field is identifiable and actionable. |
| Offline during edit | Retain all draft values, block Save, and offer retry after connectivity returns. |
| Save in progress | Prevent duplicate submission and communicate progress. |
| Save succeeds | Close editor, update Cart Page in place, preserve location/context, and restore focus to the edited item when possible. |
| Save fails | Keep editor and draft open, explain next action in plain language, and offer Retry. |
| Save timeout/unknown result | Show that MakeIt is checking the update; re-check cart state before deciding success or retry. |
| Cart section refresh failure | Do not imply mutation failed; show recovery or approved full-page reload fallback. |
| Cart item changed in another tab | Do not overwrite silently; preserve draft and request refreshed state/review. |
| Cart item deleted elsewhere | Return to Cart Page, explain item no longer exists, and never recreate it automatically. |
| Buyer leaves with dirty state | Warn where supported; leaving preserves the old cart item and discards only the unsaved draft. |

## 9. Responsive, accessibility, and older-buyer quality bar

The solution must be mobile-first because most buyer traffic is mobile, while remaining efficient on desktop.

### Responsive behavior

- Show and validate the separate desktop and mobile format settings.
- Cover Modal and Bottom sheet at the configured breakpoints, including the mobile Modal default and Bottom sheet option (PO confirmed 2026-11-08).
- Preserve access to the primary action, preview, validation feedback, and close control at narrow widths and with enlarged text.
- Define behavior for long titles, long option labels, multiple images, upload controls, errors, and keyboard navigation without relying on horizontal scrolling.
- Define what remains visible or sticky while the buyer reviews a long form; this is a design decision, not a fixed component prescription.
- Show the same required states on desktop and mobile, adapted to the available space.

### Accessibility and older-buyer quality

- Use clear hierarchy, plain-language instructions, readable text, sufficient contrast, and visible focus indicators.
- Use touch targets and interactive controls large enough for imprecise tapping; do not make the only action a small icon.
- Keep focus inside an open Modal/Bottom sheet, return focus to the edited item's CTA after close, and provide a logical focus target after Cart Page DOM replacement.
- Announce loading, validation errors, warnings, save progress, timeout checking, success, and failure to assistive technology without relying on color alone.
- Associate each error with its field and state what the buyer should do next.
- Do not make preview animation the only way to understand state; respect reduced-motion preferences.
- Preserve entered values when an error, fallback, offline state, or retry occurs.
- Ensure the editor works for guest buyers and does not expose opaque IDs, tokens, or implementation details in buyer copy.

The Designer should record the accessibility and responsive decisions in Figma annotations or the accompanying design documentation so Engineering and verification can trace them.

## 10. Required Designer outputs

The resulting design package is ready for PO review only when the Designer supplies:

- Figma source file and frames for seller Settings and buyer Cart Page editor; the final URL is recorded by the Designer when available.
- A state-complete prototype or annotated flow covering the required happy path, responsive formats, and failure/recovery matrix.
- Component mapping to the MakeIt design system, including any justified new patterns.
- Responsive behavior for desktop and mobile, including the configured Modal/Bottom sheet combinations.
- Interaction and accessibility annotations for focus, keyboard, screen reader announcements, validation, dirty state, and reduced motion.
- Buyer-facing copy for CTA, title, Save, errors, warnings, fallback, offline, timeout, conflict, and deleted-item states.
- Seller-facing copy for validation, placement preview, enablement gate, and `Needs attention` state.
- Prototype review link when separately approved; prototype code is not copied into this repository.
- A short list of open design decisions and any rule conflicts requiring PO clarification.

## 11. Designer-owned decisions

The Designer may decide, subject to the product contract and current design system:

- Information architecture and page/section composition in Settings.
- Modal versus Bottom sheet visual and interaction composition within the seller's configured choice.
- Preview gallery layout, thumbnails, zoom/view controls, and responsive arrangement.
- Form grouping, field order, progressive disclosure, and how validation is surfaced.
- Placement and visual treatment of CTA labels/icons while preserving required meaning and anchor position.
- Loading effect, success feedback, error presentation, warning presentation, and motion details within accessibility constraints.
- Exact buyer and seller microcopy, provided it preserves the required action and does not expose technical implementation.
- Breakpoints, spacing, typography, and component reuse from the current design system.

The Designer may not change scope, introduce price-affecting behavior, add unsupported Cart surfaces, execute seller JavaScript, or silently alter the linked Business Rules. Such changes require PO review and a refreshed handoff.

## 12. Input Requests

The Designer should return these inputs with the design package:

1. Which existing design-system components and tokens map cleanly to the Settings validation gate and the buyer editor? Identify any new component pattern that needs system approval.
2. Which Modal/Bottom sheet composition best preserves preview, form completion, and primary action visibility at the mobile-first breakpoints?
3. How should the UI communicate automatic placement versus manual CSS-selector placement so a medium-tech seller can diagnose a failed check without writing JavaScript?
4. What is the clearest accessible presentation for Campaign drift, Conditional Logic discard warnings, missing uploads, stale-cart conflict, and timeout-checking while preserving the buyer draft?
5. Which focus target and announcement pattern remains reliable after the active Shopify theme replaces Cart sections?
6. What prototype scenarios and representative content are needed to review long labels, many options, multiple uploads, and older-buyer readability on both mobile and desktop?

These are requests for the Designer's solution and evidence, not permission to decide product scope. Technical answers about Shopify mutation, persistence, ownership, storage, or printfile architecture belong in the separate Engineering Handoff.

## 13. Design acceptance checklist

The PO will accept this handoff's resulting design when all applicable items have evidence in Figma, annotations, or the approved prototype:

- [ ] Seller Settings are store-level, off by default, and allow turning ON the `Show Edit Button` toggle to open the configuration form before running `Validate` and saving (PO confirmed 2026-11-08).
- [ ] Desktop (`Modal`) and mobile (`Modal` default | `Bottom sheet`) formats are selectable as confirmed by PO on 2026-11-08.
- [ ] CTA text/style, editor title, Save label, theme inheritance, and supported override are represented.
- [ ] Automatic placement and CSS-selector fallback are represented with Above/Below/Left/Right and no seller JavaScript.
- [ ] Selector validation and published-theme preview block Enable on failure and explain the correction.
- [ ] Theme-change invalidation hides the CTA and exposes a clear `Needs attention` recovery path.
- [ ] Buyer flow is Cart Page-only and distinguishes eligible MakeIt items from ordinary/ineligible items.
- [ ] Restored personalization includes all supported Customize Options, uploads, and image manipulation state; Variant/Product Base editing is absent.
- [ ] Live Preview, `Loading preview`, Product Media fallback, temporary-unavailability message, and Save-allowed-on-valid-data behavior are shown.
- [ ] Validation, Conditional Logic warning, Campaign drift/unpublish, dirty state, and no-change Save-disabled behavior are shown.
- [ ] Quantity, guest buyer, focus recovery, and older-buyer/accessibility requirements are addressed.
- [ ] Save success, in-place Cart update, reload fallback, retryable failure, timeout checking, offline, stale cart, and deleted item states are shown.
- [ ] The design does not introduce pricing, unsupported Cart surfaces, seller JavaScript, or technical architecture claims.
- [ ] Figma source, component mapping, responsive annotations, prototype/review URL, and unresolved design decisions are delivered.

## 14. PO approval record

| Field | Record |
|---|---|
| PO decision | Approved |
| Approved version | 0.1 |
| Approval date | 2026-09-14 |
| Notes/conditions | Business Rules Q13–Q33 accepted |

Approval of this document authorizes the Designer to produce the UX/UI solution. It does not approve the resulting Figma or prototype; those require a separate PO review before Engineering Handoff.

## 15. Revision history

| Date | Revision | Change |
|---|---|---|
| 2026-09-14 | 0.1 | Initial PO Design Handoff drafted from the approved task specs, Business Rules, and Shopify feasibility evidence. |
| 2026-09-14 | 0.1 approved | PO approved the handoff for Designer execution. |
| 2026-11-08 | 0.2 approved | PO confirmed Mobile layout formats (`Modal` default and `Bottom sheet`) and the progressive disclosure toggle flow (turning ON `Show Edit Button` reveals the configuration form first, then the seller runs `Validate`). |
