import { screen, waitFor, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { getToggle, goBack, renderScreen, updateStorefrontSettings } from './test-utils';

/**
 * The two `ButtonStyle` instances must be fully independent — a shared object
 * reference would make editing one silently change the other.
 */
describe('Storefront Settings button styles', () => {
  it('reaches the CTA buttons screen from the menu', async () => {
    await renderScreen('CTA buttons');
    expect(screen.getByRole('heading', { name: 'CTA buttons' })).toBeInTheDocument();
  });

  it('returns to the menu from the CTA screen', async () => {
    const { user } = await renderScreen('CTA buttons');
    await goBack(user, 'CTA buttons');

    // Back on the menu, all three behaviors are listed again.
    expect(screen.getByRole('button', { name: /Preview image & interaction/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Option styles/ })).toBeInTheDocument();
  });

  it('gives the two style blocks distinct accessible names', async () => {
    await renderScreen('CTA buttons');

    expect(screen.getByRole('heading', { name: /Personalized button/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Share button style/ })).toBeInTheDocument();
  });

  it('hides the Share button style block while the Share button is off', async () => {
    const { user } = await renderScreen('CTA buttons');

    await user.click(getToggle('Show Share button'));

    // Styling a button the storefront never renders is meaningless.
    expect(screen.queryByRole('heading', { name: /Share button style/ })).not.toBeInTheDocument();
    // The personalized block is untouched by the toggle.
    expect(screen.getByRole('heading', { name: /Personalized button/ })).toBeInTheDocument();
  });

  it('restores the Share button style block when the toggle goes back on', async () => {
    const { user } = await renderScreen('CTA buttons');

    const toggle = getToggle('Show Share button');
    await user.click(toggle);
    await user.click(toggle);

    // Hiding the block must not discard the style it was editing.
    expect(screen.getByRole('heading', { name: /Share button style/ })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Share button corner radius' })).toHaveValue(12);
  });

  it('offers Button text on the personalized button only', async () => {
    await renderScreen('CTA buttons');

    // One field, not one per style block — the Share button has no equivalent.
    expect(screen.getAllByRole('textbox', { name: 'Button text' })).toHaveLength(1);
  });

  it('keeps the personalize CTA label in sync with the button-text field', async () => {
    const { user } = await renderScreen('CTA buttons');

    const field = screen.getByRole('textbox', { name: 'Button text' });
    await user.clear(field);
    await user.type(field, 'Start');

    expect(field).toHaveValue('Start');
    expect(screen.getByRole('button', { name: /^Start$/ })).toBeInTheDocument();
  });

  it('paints a chosen background colour onto the matching preview CTA', async () => {
    const { user } = await renderScreen('CTA buttons');

    /* Captured before the picker opens: its popover is a modal, so the preview
       CTAs stop being queryable once a colour field is expanded. */
    const personalizeCta = screen.getByRole('button', { name: /^Personalize$/ });
    const shareCta = screen.getByRole('button', { name: /^Share$/ });
    /* Defaults are white-on-white, so the preview yields to its own tokens
       until a colour is actually picked — nothing inline to begin with. */
    expect(personalizeCta).not.toHaveStyle({ backgroundColor: '#EB2F96' });

    await user.click(screen.getByRole('button', { name: /^Personalized button background color/ }));
    await user.click(screen.getByRole('button', { name: 'Select color #EB2F96' }));

    expect(personalizeCta).toHaveStyle({ backgroundColor: '#EB2F96' });
    /* The Share CTA is driven by its own style object. */
    expect(shareCta).not.toHaveStyle({ backgroundColor: '#EB2F96' });
  });

  it('edits the two button styles independently', async () => {
    const { user } = await renderScreen('CTA buttons');

    const personalized = screen.getByRole('spinbutton', {
      name: 'Personalized button corner radius',
    });
    const share = screen.getByRole('spinbutton', { name: 'Share button corner radius' });

    await user.clear(personalized);
    await user.type(personalized, '4');

    expect(personalized).toHaveValue(4);
    // The Share button keeps its own value — no shared reference.
    expect(share).toHaveValue(12);
  });

  describe('style block hover highlight', () => {
    /** The style section owning a control, addressed via that control. */
    function getSectionFor(controlName: string) {
      return screen
        .getByRole('spinbutton', { name: controlName })
        .closest('div[class*="optionGroup"]') as HTMLElement;
    }

    const getShareCta = () => screen.getByRole('button', { name: /^Share$/ });
    const getPersonalizeCta = () => screen.getByRole('button', { name: /^Personalize$/ });

    it('outlines the Share CTA while the Share button style block is hovered', async () => {
      const { user } = await renderScreen('CTA buttons');
      const section = getSectionFor('Share button corner radius');

      expect(getShareCta()).not.toHaveAttribute('data-highlighted');

      await user.hover(section);
      expect(getShareCta()).toHaveAttribute('data-highlighted', 'true');

      await user.unhover(section);
      expect(getShareCta()).not.toHaveAttribute('data-highlighted');
    });

    it('outlines only the CTA whose block is hovered', async () => {
      const { user } = await renderScreen('CTA buttons');

      await user.hover(getSectionFor('Share button corner radius'));
      expect(getShareCta()).toHaveAttribute('data-highlighted', 'true');
      // The other CTA must stay plain — the cue names one button, not both.
      expect(getPersonalizeCta()).not.toHaveAttribute('data-highlighted');

      await user.hover(getSectionFor('Personalized button corner radius'));
      expect(getPersonalizeCta()).toHaveAttribute('data-highlighted', 'true');
      expect(getShareCta()).not.toHaveAttribute('data-highlighted');
    });

    it('keeps the CTA mounted across a hover, so its state survives', async () => {
      const { user } = await renderScreen('CTA buttons');
      const before = getShareCta();

      await user.hover(getSectionFor('Share button corner radius'));

      /* Same node, not a replacement: remounting on hover would drop focus and
         any in-flight interaction on the button. */
      expect(getShareCta()).toBe(before);
    });

    it('traces the CTA at its own corner radius, not a fixed one', async () => {
      const { user } = await renderScreen('CTA buttons');
      const ring = () => getPersonalizeCta().parentElement as HTMLElement;

      await user.hover(getSectionFor('Personalized button corner radius'));

      /* Default is a 12px custom radius; the ring sits 2px outside the button,
         so it carries that much more radius to stay concentric. */
      expect(ring().style.getPropertyValue('--cta-ring-radius')).toBe('calc(12px + 2px)');

      /* Switching to Pill must reshape the ring, not leave it at 12px. Both
         style blocks have a `Pill` tab, so it is scoped to this button's own
         corner-radius group. */
      const radiusGroup = screen.getByRole('tablist', {
        name: 'Personalized button corner radius mode',
      });
      await user.click(within(radiusGroup).getByRole('tab', { name: 'Pill' }));

      expect(ring().style.getPropertyValue('--cta-ring-radius')).toBe(
        'calc(var(--radius-9999) + 2px)',
      );
    });

    it('drops the outline when the merchant navigates back to the menu', async () => {
      const { user } = await renderScreen('CTA buttons');

      await user.hover(getSectionFor('Share button corner radius'));
      expect(getShareCta()).toHaveAttribute('data-highlighted', 'true');

      /* Leaving unmounts the hovered section, which fires no pointerleave — the
         outline must not survive as a stale highlight. The preview pane is a
         sibling of the sidebar, so the CTA stays on screen to assert against. */
      await goBack(user, 'CTA buttons');

      expect(getShareCta()).not.toHaveAttribute('data-highlighted');
    });
  });

  /**
   * The device scope select on a CTA section header picks which of the two
   * stored records the controls below it write. It used to be local state that
   * relabelled the header without redirecting the write, so a merchant could
   * choose Mobile, restyle the button, and silently overwrite Desktop.
   */
  describe('per-device styling', () => {
    /** Opens a section's device menu and picks one entry. */
    async function selectDevice(
      user: ReturnType<typeof userEvent.setup>,
      section: string,
      device: 'Desktop' | 'Mobile',
    ) {
      await user.click(
        screen.getByRole('button', { name: new RegExp(`^${section} — applies to`) }),
      );
      /* `menuitemradio`, not `menuitem`: the menu is `selectionMode='single'`,
         so react-aria marks each row as a radio. */
      await user.click(screen.getByRole('menuitemradio', { name: device }));
    }

    const radiusField = (label: string) => screen.getByRole('spinbutton', { name: label });

    it('keeps each device on its own value as the scope switches', async () => {
      const { user } = await renderScreen('CTA buttons');
      const label = 'Personalized button corner radius';

      // Desktop is the initial scope; give it a value mobile will not share.
      await user.clear(radiusField(label));
      await user.type(radiusField(label), '20');

      await selectDevice(user, 'Personalized button', 'Mobile');
      // Mobile still holds the default, proving the desktop edit did not leak.
      expect(radiusField(label)).toHaveValue(12);

      await user.clear(radiusField(label));
      await user.type(radiusField(label), '4');

      // Returning to desktop must show its own 20, not mobile's 4.
      await selectDevice(user, 'Personalized button', 'Desktop');
      expect(radiusField(label)).toHaveValue(20);
    });

    it('scopes the Personalize label per device, as the API stores it', async () => {
      const { user } = await renderScreen('CTA buttons');
      const field = () => screen.getByRole('textbox', { name: 'Button text' });

      await selectDevice(user, 'Personalized button', 'Mobile');
      await user.clear(field());
      await user.type(field(), 'Tap me');

      await selectDevice(user, 'Personalized button', 'Desktop');
      expect(field()).toHaveValue('Personalize');
    });

    it('holds a scope per section, so the two CTAs do not share one', async () => {
      const { user } = await renderScreen('CTA buttons');

      await selectDevice(user, 'Personalized button', 'Mobile');

      /* The Share header must still read Desktop — a screen-wide scope would
         have moved both at once. */
      expect(
        screen.getByRole('button', { name: 'Share button style — applies to Desktop' }),
      ).toBeInTheDocument();
    });

    it('sends both devices independently on save', async () => {
      updateStorefrontSettings.mockResolvedValue(undefined);
      const { user } = await renderScreen('CTA buttons');
      const label = 'Personalized button corner radius';

      await selectDevice(user, 'Personalized button', 'Mobile');
      await user.clear(radiusField(label));
      await user.type(radiusField(label), '4');

      await goBack(user, 'CTA buttons');
      await user.click(screen.getByRole('button', { name: 'Save' }));

      await waitFor(() => expect(updateStorefrontSettings).toHaveBeenCalledTimes(1));

      const [, body] = updateStorefrontSettings.mock.calls[0];
      expect(body.ctaButtons.personalizedButton.mobile.cornerRadius.customSize).toBe(4);
      // Desktop keeps its own value in the same payload.
      expect(body.ctaButtons.personalizedButton.desktop.cornerRadius.customSize).toBe(12);
    });
  });
});
