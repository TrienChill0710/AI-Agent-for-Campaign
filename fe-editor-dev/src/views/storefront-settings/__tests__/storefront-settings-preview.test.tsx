import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getToggle, renderScreen, renderView } from './test-utils';

/** The preview's own CTA stack, addressed via the demo-only description. */
function getPreviewButton(name: RegExp) {
  return screen.getByRole('button', { name });
}

describe('Storefront Settings live preview', () => {
  it('renders the storefront mock copy', async () => {
    await renderView();

    expect(screen.getByText('MAKERS')).toBeInTheDocument();
    expect(screen.getByText(/Personalised Daddy\/Grandad's Lion Gang Pillow/)).toBeInTheDocument();
    expect(screen.getByText('£18.45')).toBeInTheDocument();
    expect(screen.getByText('£44.95')).toBeInTheDocument();
  });

  it('labels the personalize CTA from personalizedButtonText', async () => {
    await renderView();
    expect(getPreviewButton(/^Personalize$/)).toBeInTheDocument();
  });

  it('shows the Share CTA only while Show Share button is on', async () => {
    const { user } = await renderScreen('CTA buttons');

    // On by default, as the reference frame's preview draws it.
    expect(screen.getByRole('button', { name: /^Share$/ })).toBeInTheDocument();

    await user.click(getToggle('Show Share button'));
    expect(screen.queryByRole('button', { name: /^Share$/ })).not.toBeInTheDocument();

    await user.click(getToggle('Show Share button'));
    expect(screen.getByRole('button', { name: /^Share$/ })).toBeInTheDocument();
  });

  it('draws the personalize hint as a visible pill, not screen-reader-only', async () => {
    await renderView();

    // Default style is MODAL, so the hint applies.
    const hint = screen.getByRole('status');
    // Curly quotes verbatim from Figma.
    expect(hint).toHaveTextContent('Click “Personalize” to preview');
    expect(hint.className).not.toMatch(/sr-only/);
  });

  it('applies validated inline styling to a styled CTA', async () => {
    await renderView();

    const personalize = getPreviewButton(/^Personalize$/);
    // Figma `175:89487`: custom 2px border, radius/12, T14/Bold label.
    expect(personalize.style.borderWidth).toBe('2px');
    expect(personalize.style.borderRadius).toBe('12px');
    expect(personalize.style.fontSize).toBe('14px');
  });

  it('offers a zoom affordance only when a zoom mode is chosen', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    expect(
      screen.queryByRole('button', { name: /Open the enlarged product view/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Zoom on click/ }));

    expect(
      screen.getByRole('button', { name: /Open the enlarged product view/ }),
    ).toBeInTheDocument();
  });

  it('renders the inline personalize form under On Product page', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    expect(screen.queryByText('Personalize your pillow')).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /On Product page/ }));

    expect(screen.getByText('Personalize your pillow')).toBeInTheDocument();
  });

  it('replaces the product copy with the option form under On Product page', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    await user.click(screen.getByRole('radio', { name: /On Product page/ }));

    /* The design gives the whole right column to the editor, so the price and
       title step aside rather than sitting above the fields. */
    expect(screen.queryByText('£18.45')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Kid #1 Name')).toBeInTheDocument();
  });

  it('labels the product-page CTA Show Preview and keeps the storefront actions', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    await user.click(screen.getByRole('radio', { name: /On Product page/ }));

    /* The options are already on screen, so the CTA renders the result instead
       of opening the editor — `personalizedButtonText` does not apply here. */
    expect(screen.getByRole('button', { name: /Show Preview/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Personalize$/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add to cart/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Share$/ })).toBeInTheDocument();
  });

  it('drives the kid name rows from the Number of Kids stepper', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    await user.click(screen.getByRole('radio', { name: /On Product page/ }));

    // The design shows three rows at the default count of three.
    expect(screen.getByLabelText('Kid #3 Name')).toBeInTheDocument();
    expect(screen.queryByLabelText('Kid #4 Name')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Increase Number of Kids' }));
    expect(screen.getByLabelText('Kid #4 Name')).toBeInTheDocument();
  });

  it('opens no in-frame popup under On Product page', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    await user.click(screen.getByRole('radio', { name: /On Product page/ }));

    // The form is already inline, so there is nothing for a popup to add.
    expect(screen.queryByText('Personalize your item')).not.toBeInTheDocument();
  });

  it('does not re-open a left-open popup when returning to On Popup modal', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    await user.click(getPreviewButton(/^Personalize$/));
    expect(screen.getByText('Personalize your item')).toBeInTheDocument();

    // Leave the modal layout with the popup still open, then come back.
    await user.click(screen.getByRole('radio', { name: /On Product page/ }));
    await user.click(screen.getByRole('radio', { name: /On Popup modal/ }));

    expect(screen.queryByText('Personalize your item')).not.toBeInTheDocument();
    expect(getPreviewButton(/^Personalize$/)).toBeInTheDocument();
  });

  describe('mobile preview', () => {
    /** Switch the preview to the phone frame. */
    async function showMobile(user: Awaited<ReturnType<typeof renderView>>['user']) {
      await user.click(screen.getByRole('button', { name: 'Preview mobile layout' }));
    }

    it('paints no hint pill, even with sticky preview on', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      // Desktop shows one by default (Figma `336:66781`).
      expect(screen.getByRole('status')).toBeInTheDocument();

      await user.click(getToggle('Keep preview visible while scrooling'));
      await showMobile(user);

      /* At 343px a pill would cover the CTA stack it points at, so the mobile
         design paints none regardless of which hint would apply. */
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('offers no zoom while Enable zoom on mobile is off', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(screen.getByRole('radio', { name: /Zoom on click/ }));
      // Desktop honours the chosen mode regardless of the mobile toggle.
      expect(
        screen.getByRole('button', { name: /Open the enlarged product view/ }),
      ).toBeInTheDocument();

      await showMobile(user);

      /* The phone only zooms while the toggle is on, so the artwork falls back
         to an inert frame rather than a zoom button. */
      expect(screen.queryByRole('button', { name: /Open the enlarged product view/ })).toBeNull();
    });

    it('zooms on a phone once Enable zoom on mobile is on', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(screen.getByRole('radio', { name: /Zoom on click/ }));
      await user.click(getToggle('Enable zoom on mobile'));
      await showMobile(user);

      await user.click(screen.getByRole('button', { name: /Open the enlarged product view/ }));
      expect(screen.getByRole('button', { name: /Close the enlarged view/ })).toBeInTheDocument();
    });

    it('closes an open zoom view when the phone cannot zoom', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(screen.getByRole('radio', { name: /Zoom on click/ }));
      await user.click(screen.getByRole('button', { name: /Open the enlarged product view/ }));

      await showMobile(user);

      /* Leaving it open would keep showing a behaviour the storefront no longer
         offers on this device. */
      expect(screen.queryByRole('button', { name: /Close the enlarged view/ })).toBeNull();
    });

    it('shows the demo disclaimer inside the popup', async () => {
      const { user } = await renderView();
      await showMobile(user);

      await user.click(getPreviewButton(/^Personalize$/));

      expect(screen.getByText(/Personalization demonstration opened/)).toBeInTheDocument();
    });

    it('pins Add to card inside the popup', async () => {
      const { user } = await renderView();
      await showMobile(user);

      await user.click(getPreviewButton(/^Personalize$/));

      // `card` is verbatim from the design, and only the phone frame shows it.
      expect(screen.getByRole('button', { name: /Add to card/ })).toBeInTheDocument();
    });

    it('keeps the popup chrome desktop-only where the design does', async () => {
      const { user } = await renderView();

      await user.click(getPreviewButton(/^Personalize$/));

      expect(screen.queryByText(/Personalization demonstration opened/)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Add to card/ })).not.toBeInTheDocument();
    });
  });

  it('switches the device layout without altering any setting', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    await user.click(getToggle('Allow zoom'));
    expect(getToggle('Allow zoom')).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Preview mobile layout' }));
    expect(screen.getByRole('button', { name: 'Preview mobile layout' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    expect(getToggle('Allow zoom')).toBeChecked();
  });

  it('describes every preview CTA as a demonstration', async () => {
    await renderView();

    const personalize = getPreviewButton(/^Personalize$/);
    const describedBy = personalize.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy as string)?.textContent).toMatch(
      /No storefront action is performed/,
    );
  });

  it('opens the personalize popup inside the preview and closes on the X', async () => {
    const { user } = await renderView();

    // Closed until the shopper-facing CTA is used (Figma `175:71938`).
    expect(screen.queryByText('Personalize your item')).not.toBeInTheDocument();

    await user.click(getPreviewButton(/^Personalize$/));
    expect(screen.getByText('Personalize your item')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Close the personalize preview/ }));
    expect(screen.queryByText('Personalize your item')).not.toBeInTheDocument();
  });

  it('paints the personalize popup inside the preview, not as an editor dialog', async () => {
    const { user } = await renderView();

    await user.click(getPreviewButton(/^Personalize$/));

    /* A real dialog would trap focus and block the sidebar, so the merchant
       could not change a setting while watching the popup update. */
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Preview mobile layout/ })).toBeEnabled();
  });

  it('shows the full option set from the design inside the popup', async () => {
    const { user } = await renderView();

    await user.click(getPreviewButton(/^Personalize$/));

    expect(screen.getByText('Personalize your pillow')).toBeInTheDocument();
    expect(screen.getByText('Upload photo')).toBeInTheDocument();
    expect(screen.getByText('Select photos')).toBeInTheDocument();
    expect(screen.getByText('Enter Name For Dad/Grandad')).toBeInTheDocument();
    expect(screen.getByText("Daddy's Gang")).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Number of Kids' })).toBeInTheDocument();
  });

  it('keeps settings while navigating between menu screens', async () => {
    const { user } = await renderScreen('Preview image & interaction');

    await user.click(getToggle('Allow rotate'));
    expect(getToggle('Allow rotate')).toBeChecked();

    // Out to the menu and back — state lives above the sidebar, so it survives.
    await user.click(screen.getByRole('button', { name: /Preview image & interaction/ }));
    await user.click(screen.getByRole('button', { name: /Preview image & interaction/ }));

    expect(getToggle('Allow rotate')).toBeChecked();
  });

  describe('zoom view', () => {
    /** Reaches the zoom trigger, which only exists under `Zoom on click`. */
    async function openZoom(user: Awaited<ReturnType<typeof renderView>>['user']) {
      await user.click(screen.getByRole('radio', { name: /Zoom on click/ }));
      await user.click(screen.getByRole('button', { name: /Open the enlarged product view/ }));
    }

    it('opens from the artwork and closes on the X', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      expect(screen.queryByRole('button', { name: /Close the enlarged view/ })).toBeNull();

      await openZoom(user);
      expect(screen.getByRole('button', { name: /Close the enlarged view/ })).toBeInTheDocument();

      /* Regression guard: the viewport layer fills the frame and follows this
         button in DOM order, so at an equal z-index it covered the button and
         swallowed the click. */
      await user.click(screen.getByRole('button', { name: /Close the enlarged view/ }));
      expect(screen.queryByRole('button', { name: /Close the enlarged view/ })).toBeNull();
    });

    it('greys out the unavailable direction instead of removing it', async () => {
      const { user } = await renderScreen('Preview image & interaction');
      await openZoom(user);

      /* Both controls stay mounted at every scale (Figma `159:65304`), so the
         pill keeps a constant width and nothing shifts under the cursor. */
      expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Zoom in' })).toBeEnabled();

      await user.click(screen.getByRole('button', { name: 'Zoom in' }));

      expect(screen.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
    });

    it('reopens at fit scale after being closed while zoomed', async () => {
      const { user } = await renderScreen('Preview image & interaction');
      await openZoom(user);

      // Zoom in, then close — the next open must not start mid-zoom.
      await user.click(screen.getByRole('button', { name: 'Zoom in' }));
      expect(screen.getByRole('button', { name: 'Zoom out' })).toBeEnabled();

      await user.click(screen.getByRole('button', { name: /Close the enlarged view/ }));
      await user.click(screen.getByRole('button', { name: /Open the enlarged product view/ }));

      expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Zoom in' })).toBeEnabled();
    });

    it('keeps the sidebar reachable while the zoom is open', async () => {
      const { user } = await renderScreen('Preview image & interaction');
      await openZoom(user);

      /* The design paints the zoom inside the preview frame, not over the
         viewport, so a merchant can keep changing settings. A real dialog would
         trap focus and make these inert. */
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('radio', { name: /No zoom/ })).toBeEnabled();
    });
  });

  describe('sticky preview hover highlight', () => {
    /** The artwork frame in the preview, whichever branch rendered it. */
    function getArtworkFrame() {
      return screen.getByTestId('preview-artwork-frame');
    }

    /** The Sticky preview section, reached via its toggle's row. */
    function getStickySection() {
      return getToggle('Keep preview visible while scrooling').closest(
        'div[class*="optionGroup"]',
      ) as HTMLElement;
    }

    it('outlines the preview artwork while the Sticky preview section is hovered', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      expect(getArtworkFrame()).not.toHaveAttribute('data-highlighted');

      await user.hover(getStickySection());
      expect(getArtworkFrame()).toHaveAttribute('data-highlighted', 'true');

      await user.unhover(getStickySection());
      expect(getArtworkFrame()).not.toHaveAttribute('data-highlighted');
    });

    it('drops the outline when the merchant navigates back to the menu', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.hover(getStickySection());
      expect(getArtworkFrame()).toHaveAttribute('data-highlighted', 'true');

      /* Leaving unmounts the hovered section, which fires no pointerleave — the
         outline must not survive as a stale highlight. */
      await user.click(screen.getByRole('button', { name: /Preview image & interaction/ }));

      expect(getArtworkFrame()).not.toHaveAttribute('data-highlighted');
    });

    it('leaves the outline off while the personalize popup covers the artwork', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(getPreviewButton(/^Personalize$/));
      await user.hover(getStickySection());

      // The popup hides the frame, so an outline would point at nothing visible.
      expect(getArtworkFrame()).not.toHaveAttribute('data-highlighted');
    });
  });

  describe('zoom option hover highlight', () => {
    /** The artwork frame in the preview, whichever branch rendered it. */
    function getArtworkFrame() {
      return screen.getByTestId('preview-artwork-frame');
    }

    function getZoomOption(name: RegExp) {
      return screen.getByRole('radio', { name });
    }

    it.each([
      /No zoom/,
      /Zoom on hover/,
      /Zoom on click/,
    ])('outlines the preview artwork while %s is hovered', async (name) => {
      const { user } = await renderScreen('Preview image & interaction');

      expect(getArtworkFrame()).not.toHaveAttribute('data-highlighted');

      await user.hover(getZoomOption(name));
      expect(getArtworkFrame()).toHaveAttribute('data-highlighted', 'true');

      await user.unhover(getZoomOption(name));
      expect(getArtworkFrame()).not.toHaveAttribute('data-highlighted');
    });

    /* The highlight is scoped to the three chips: the heading and the
       mobile-zoom row do not govern how the artwork itself renders. */
    it('leaves the outline off while the mobile-zoom row is hovered', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.hover(getToggle('Enable zoom on mobile'));

      expect(getArtworkFrame()).not.toHaveAttribute('data-highlighted');
    });

    it('drops the outline when the section is collapsed under the pointer', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.hover(getZoomOption(/Zoom on hover/));
      expect(getArtworkFrame()).toHaveAttribute('data-highlighted', 'true');

      /* Collapsing unmounts the hovered chip, which fires no pointerleave — the
         outline must not survive as a stale highlight. */
      await user.click(screen.getByRole('button', { name: 'Collapse Zoom preview' }));

      expect(getArtworkFrame()).not.toHaveAttribute('data-highlighted');
    });
  });

  describe('upload-tool hover highlight', () => {
    const TOOL_ROWS = ['Allow zoom', 'Allow rotate', 'Allow move', 'Resize to fit preview area'];

    /** A tool row, reached via its toggle's enclosing row. */
    function getToolRow(label: string) {
      return getToggle(label).closest('div[class*="row"]') as HTMLElement;
    }

    /**
     * The popup's artwork, whichever branch the current settings render — the
     * edit canvas while any image tool is on, the plain frame otherwise.
     */
    function getPopupArtwork() {
      return (
        screen.queryByTestId('image-edit-canvas') ?? screen.getByTestId('personalize-modal-artwork')
      );
    }

    it.each(TOOL_ROWS)('outlines the popup artwork while %s is hovered', async (label) => {
      const { user } = await renderScreen('Preview image & interaction');
      await user.click(getPreviewButton(/^Personalize$/));

      expect(getPopupArtwork()).not.toHaveAttribute('data-highlighted');

      await user.hover(getToolRow(label));
      expect(getPopupArtwork()).toHaveAttribute('data-highlighted', 'true');

      await user.unhover(getToolRow(label));
      expect(getPopupArtwork()).not.toHaveAttribute('data-highlighted');
    });

    /* Every image tool defaults off, so the popup opens on the plain product
       shot rather than the edit canvas. The rows still govern that frame, so
       the cue has to reach whichever branch is actually on screen. */
    it('outlines the plain artwork branch when no image tool is enabled', async () => {
      const { user } = await renderScreen('Preview image & interaction');
      await user.click(getPreviewButton(/^Personalize$/));

      expect(screen.queryByTestId('image-edit-canvas')).toBeNull();

      await user.hover(getToolRow('Resize to fit preview area'));
      expect(screen.getByTestId('personalize-modal-artwork')).toHaveAttribute(
        'data-highlighted',
        'true',
      );
    });

    /* Turning a tool on swaps the popup to the edit canvas. The cue must follow
       it there rather than staying bound to the branch it first painted. */
    it('outlines the edit canvas once an image tool is enabled', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.click(getToggle('Allow zoom'));
      await user.click(getPreviewButton(/^Personalize$/));

      expect(screen.queryByTestId('personalize-modal-artwork')).toBeNull();

      await user.hover(getToolRow('Allow rotate'));
      expect(screen.getByTestId('image-edit-canvas')).toHaveAttribute('data-highlighted', 'true');
    });

    /* The popup is where this artwork lives, so with it closed there is nothing
       to outline — the storefront artwork behind must not stand in for it. */
    it('leaves the storefront artwork alone while the popup is closed', async () => {
      const { user } = await renderScreen('Preview image & interaction');

      await user.hover(getToolRow('Allow zoom'));

      expect(screen.getByTestId('preview-artwork-frame')).not.toHaveAttribute('data-highlighted');
    });

    it('drops the outline when the section is collapsed under the pointer', async () => {
      const { user } = await renderScreen('Preview image & interaction');
      await user.click(getPreviewButton(/^Personalize$/));

      await user.hover(getToolRow('Allow zoom'));
      expect(getPopupArtwork()).toHaveAttribute('data-highlighted', 'true');

      await user.click(
        screen.getByRole('button', {
          name: 'Collapse Preview with upload image',
        }),
      );

      expect(getPopupArtwork()).not.toHaveAttribute('data-highlighted');
    });
  });
});
