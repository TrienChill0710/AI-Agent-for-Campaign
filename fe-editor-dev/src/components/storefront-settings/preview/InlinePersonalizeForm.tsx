'use client';

import { useState } from 'react';
import patternSwatch from '@/assets/images/storefront-settings/pattern-swatch.png';
import Stepper from '@/components/storefront-settings/controls/Stepper';
import type { BuyerPhotoEdit } from '@/hooks/useBuyerPhotoEdit';
import styles from '@/styles/storefront-settings/inline-personalize-form.module.css';
import PersonalizeChipRow from './PersonalizeChipRow';
import PersonalizeOptionSelect from './PersonalizeOptionSelect';
import PersonalizePhotoUploadRow from './PersonalizePhotoUploadRow';

/* Static import resolves to an object under Next but a bare path in tests —
   see `ProductArtwork` for the same guard. */
const patternSwatchSrc = typeof patternSwatch === 'string' ? patternSwatch : patternSwatch.src;

/** Sample option copy from the design's personalize form (Figma `0:655`). */
const PANEL_TITLE = 'Personalize your pillow';
const SIZE_LABEL = 'Select size';
const SIZE_OPTIONS = [{ value: 'S' }, { value: 'M' }, { value: 'L' }];
/* Figma labels both rows "Select size", which reads as a duplicate on screen
   and gives the two groups the same accessible name. Corrected here at the
   product owner's request; logged for design to match. */
const PATTERN_LABEL = 'Select type';
const PATTERN_COUNT = 4;
/* All four draw the same sample artwork, so each needs its own name to be
   distinguishable — the image itself carries no label. */
const PATTERN_OPTIONS = Array.from({ length: PATTERN_COUNT }, (_, index) => ({
  value: String(index),
  image: patternSwatchSrc,
  label: `Pattern ${index + 1}`,
}));
const UPLOAD_LABEL = 'Upload photo';
const NAME_LABEL = 'Enter Name For Dad/Grandad';
const NAME_PLACEHOLDER = 'Select...';
const TITLE_LABEL = 'Select title';

/* Sample choices, matching the pillow the preview draws. Mock data by design:
   the preview demonstrates a storefront option, and the merchant's real
   product will carry its own list. */
const NAME_OPTIONS = ['Dad', 'Daddy', 'Papa', 'Grandad', 'Grandpa', 'Pops'];
const TITLE_OPTIONS = ["Daddy's Gang", "Grandad's Gang", "Papa's Pride", "Daddy's Little Lions"];
const KIDS_LABEL = 'Number of Kids';
const KID_NAME_PLACEHOLDER = 'Please enter your name';
const DEFAULT_KIDS = 3;
const MIN_KIDS = 1;
const MAX_KIDS = 8;

export interface InlinePersonalizeFormProps {
  /**
   * Clip the field stack to the panel height and scroll it, as both the modal
   * (Figma `0:655`) and the product-page layout do — each overflows its frame.
   */
  isScrollClipped?: boolean;
  /** Storefront CTAs rendered under the fields, product-page layout only. */
  footer?: React.ReactNode;
  /**
   * Traces the panel with the rotating gradient border while the `Option
   * styles` screen is hovered, so the merchant can see which preview element
   * that screen governs.
   */
  isHighlighted?: boolean;
  /**
   * Traces each swatch chip in both option rows with the gradient border while
   * the `Swatch option` section is hovered. Independent of `isHighlighted`: that
   * one rings the panel, this one rings the chips inside it.
   */
  areSwatchesHighlighted?: boolean;
  /**
   * Traces the `Select type` swatches with the gradient border while the
   * `Tooltip type` section is hovered.
   *
   * Separate from `areSwatchesHighlighted`: that one rings every chip in both
   * rows, since `Swatch option` shapes them all, while the tooltip belongs to
   * the pattern swatches alone.
   */
  areTypeSwatchesHighlighted?: boolean;
  /**
   * Custom tooltip shown when a shopper hovers a `Select type` swatch, from
   * `resolveSwatchTooltipText`. `null` when the storefront shows none.
   */
  swatchTooltipText?: string | null;
  /**
   * Shape and footprint for the chips, from `Swatch option > Type` / `Size`.
   * Omitted when the preview renders without settings, leaving the chips on
   * their resting stylesheet size.
   */
  chipStyle?: React.CSSProperties;
  /**
   * Fill, border colour and corner radius from `Option form`, via
   * `optionFormStyleToCss`. Omitted when the preview renders without settings,
   * leaving the panel on its resting stylesheet surface.
   */
  panelStyle?: React.CSSProperties;
  /**
   * The shared buyer-photo state, owned by `StorefrontPreviewPane`. Passed
   * straight to the upload row, which needs it to open the `Edit image`
   * overlay. Omitted where the form renders without a preview frame around it,
   * leaving the row on its own local photo state.
   */
  photoEdit?: BuyerPhotoEdit;
  /**
   * Traces the photo upload row with the gradient border while the `Preview
   * with upload image` rows are hovered — that section governs the row and the
   * editor behind its `Edit` button.
   */
  isPhotoRowHighlighted?: boolean;
}

/**
 * The personalization option stack (Figma `0:655`).
 *
 * Shown beside the product under `PreviewStyle.PRODUCT_PAGE` and inside the
 * modal preview. Every field is an inert stand-in except the kid-count stepper,
 * which is stateful only so the control reads as a real stepper — the value is
 * local demo state and never reaches settings.
 */
export default function InlinePersonalizeForm({
  isScrollClipped = false,
  footer,
  isHighlighted = false,
  areSwatchesHighlighted = false,
  areTypeSwatchesHighlighted = false,
  swatchTooltipText,
  chipStyle,
  panelStyle,
  photoEdit,
  isPhotoRowHighlighted = false,
}: InlinePersonalizeFormProps) {
  const [kidCount, setKidCount] = useState(DEFAULT_KIDS);
  /* Buyer choices, local to the preview. Ephemeral like the kid count and the
     image transform: they demonstrate the storefront and never reach settings,
     so closing the popup discards them. */
  const [size, setSize] = useState<string | null>(null);
  const [pattern, setPattern] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [title, setTitle] = useState(TITLE_OPTIONS[0]);

  return (
    <div
      /* The highlighted class *replaces* `inlineForm` rather than stacking on
         it: it restates the panel's layout and would otherwise fight that
         rule's resting border for the cascade. `isClipped` stacks on either. */
      className={[
        isHighlighted ? styles.inlineFormHighlighted : styles.inlineForm,
        isScrollClipped && styles.isClipped,
      ]
        .filter(Boolean)
        .join(' ')}
      /* While the ring is on, its conic gradient owns `background`, so the
         merchant's fill cannot be set there — it would replace the gradient and
         erase the highlight. It rides the ring's inner layer instead, which is
         what `--highlight-inner` paints; `borderColor` is likewise dropped,
         since the ring's border is the gradient itself. */
      style={
        isHighlighted && panelStyle
          ? {
              borderRadius: panelStyle.borderRadius,
              ['--highlight-inner' as string]:
                panelStyle.backgroundColor ?? 'var(--background-common-surface)',
            }
          : panelStyle
      }
      /* Mirrors the artwork targets, so a test can assert the outline without
         reaching for a hashed CSS-module class name. */
      data-testid='inline-personalize-form'
      data-highlighted={isHighlighted ? 'true' : undefined}
    >
      <span className={styles.inlineFormTitle}>{PANEL_TITLE}</span>

      {/* Both rows are swatch rows, so `Swatch option` governs both — the
          design's gradient traces the size chips and the pattern swatches
          together. */}
      <PersonalizeChipRow
        heading={SIZE_LABEL}
        options={SIZE_OPTIONS}
        selected={size}
        onSelect={setSize}
        isHighlighted={areSwatchesHighlighted}
        chipStyle={chipStyle}
      />

      {/* `Tooltip type` governs this row alone, so either section's hover
          lights it — `Swatch option` shapes these chips too. */}
      <PersonalizeChipRow
        heading={PATTERN_LABEL}
        options={PATTERN_OPTIONS}
        selected={pattern}
        onSelect={setPattern}
        isHighlighted={areSwatchesHighlighted || areTypeSwatchesHighlighted}
        chipStyle={chipStyle}
        tooltipText={swatchTooltipText}
      />

      <span className={styles.inlineFieldLabel}>{UPLOAD_LABEL}</span>
      <PersonalizePhotoUploadRow photoEdit={photoEdit} isHighlighted={isPhotoRowHighlighted} />

      <span className={styles.inlineFieldLabel}>{NAME_LABEL}</span>
      <PersonalizeOptionSelect
        label={NAME_LABEL}
        value={name}
        onChange={setName}
        options={NAME_OPTIONS}
        placeholder={NAME_PLACEHOLDER}
      />

      <span className={styles.inlineFieldLabel}>{TITLE_LABEL}</span>
      <PersonalizeOptionSelect
        label={TITLE_LABEL}
        value={title}
        onChange={setTitle}
        options={TITLE_OPTIONS}
      />

      <span className={styles.inlineFieldLabel}>{KIDS_LABEL}</span>
      <Stepper
        label={KIDS_LABEL}
        value={kidCount}
        onChange={setKidCount}
        min={MIN_KIDS}
        max={MAX_KIDS}
        variant='bordered'
      />

      {/* One name row per kid, so the stepper visibly drives the form — the
          design shows three rows at a count of three. */}
      {Array.from({ length: kidCount }, (_, index) => {
        const label = `Kid #${index + 1} Name`;

        return (
          <label key={index} className={styles.kidField}>
            <span className={styles.inlineFieldLabel}>{label}</span>
            <input
              type='text'
              className={styles.kidInput}
              placeholder={KID_NAME_PLACEHOLDER}
              aria-label={label}
            />
          </label>
        );
      })}

      {/* The product-page layout puts the storefront CTAs under the fields
          (see the `Product Page Preview` design); the modal has none. */}
      {footer}
    </div>
  );
}
