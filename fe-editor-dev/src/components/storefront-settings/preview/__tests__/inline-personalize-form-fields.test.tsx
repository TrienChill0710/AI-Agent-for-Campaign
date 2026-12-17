import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import InlinePersonalizeForm from '../InlinePersonalizeForm';

beforeAll(() => {
  /* jsdom has no blob URLs, and the upload row makes one per accepted file. */
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};
});

function renderForm() {
  const user = userEvent.setup();
  render(<InlinePersonalizeForm />);
  return { user };
}

/** A PNG of `bytes` length, which `validateImageFile` measures. */
function imageFile(name = 'photo.png', type = 'image/png', bytes = 1024) {
  return new File([new Uint8Array(bytes)], name, { type });
}

/**
 * Puts a file on the input and fires `change`, bypassing the `accept` filter
 * that `user.upload` enforces — the only way to reach the component's own
 * type check, which is what guards drag-and-drop in a real browser.
 */
async function dropFile(input: HTMLElement, file: File) {
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  fireEvent.change(input);
  /* The stub shadows the real `files` getter, which would otherwise pin the
     input to this file and make a later `user.upload` a no-op. */
  delete (input as unknown as Record<string, unknown>).files;
}

const sizeGroup = () => screen.getByRole('group', { name: 'Select size' });
const patternGroup = () => screen.getByRole('group', { name: 'Select type' });

describe('InlinePersonalizeForm buyer fields', () => {
  describe('size selection', () => {
    it('starts with no size chosen', () => {
      renderForm();

      for (const chip of within(sizeGroup()).getAllByRole('radio')) {
        expect(chip).not.toBeChecked();
      }
    });

    it('marks the clicked size and leaves the others alone', async () => {
      const { user } = renderForm();

      await user.click(within(sizeGroup()).getByRole('radio', { name: 'M' }));

      expect(within(sizeGroup()).getByRole('radio', { name: 'M' })).toBeChecked();
      expect(within(sizeGroup()).getByRole('radio', { name: 'S' })).not.toBeChecked();
    });

    /* Exclusive by design: a second choice replaces the first rather than
       adding to it. */
    it('moves the selection when another size is clicked', async () => {
      const { user } = renderForm();

      await user.click(within(sizeGroup()).getByRole('radio', { name: 'M' }));
      await user.click(within(sizeGroup()).getByRole('radio', { name: 'L' }));

      expect(within(sizeGroup()).getByRole('radio', { name: 'L' })).toBeChecked();
      expect(within(sizeGroup()).getByRole('radio', { name: 'M' })).not.toBeChecked();
    });
  });

  /* The swatches sit in the same 40px frame as the size chips, so leaving them
     inert beside a selectable row would read as broken. */
  it('selects a pattern swatch independently of the size', async () => {
    const { user } = renderForm();

    await user.click(within(sizeGroup()).getByRole('radio', { name: 'M' }));
    await user.click(within(patternGroup()).getByRole('radio', { name: 'Pattern 2' }));

    expect(within(patternGroup()).getByRole('radio', { name: 'Pattern 2' })).toBeChecked();
    // The size choice is untouched by a pattern click.
    expect(within(sizeGroup()).getByRole('radio', { name: 'M' })).toBeChecked();
  });

  /* The system `Select` renders a button that opens a popover listbox, rather
     than a native <select> — so a choice is made by opening the menu and
     clicking an option, exactly as a buyer would. */
  describe('option dropdowns', () => {
    const nameTrigger = () => screen.getByRole('button', { name: /Enter Name For Dad\/Grandad/ });
    const titleTrigger = () => screen.getByRole('button', { name: /Select title/ });

    it('offers the mock names, starting on the placeholder', async () => {
      const { user } = renderForm();

      expect(nameTrigger()).toHaveTextContent('Select...');

      await user.click(nameTrigger());
      for (const name of ['Dad', 'Grandad', 'Papa']) {
        expect(screen.getByRole('option', { name })).toBeInTheDocument();
      }
    });

    it('keeps the chosen name', async () => {
      const { user } = renderForm();

      await user.click(nameTrigger());
      await user.click(screen.getByRole('option', { name: 'Grandad' }));

      expect(nameTrigger()).toHaveTextContent('Grandad');
    });

    it('offers the mock titles, starting on the first', async () => {
      const { user } = renderForm();

      expect(titleTrigger()).toHaveTextContent("Daddy's Gang");

      await user.click(titleTrigger());
      await user.click(screen.getByRole('option', { name: "Papa's Pride" }));

      expect(titleTrigger()).toHaveTextContent("Papa's Pride");
    });
  });

  describe('photo upload', () => {
    const uploadInput = () => screen.getByTestId('personalize-photo-input');

    it('shows the prompt until a photo is chosen', () => {
      renderForm();

      expect(screen.getByText('Choose and upload photo')).toBeInTheDocument();
    });

    /* The chosen state drops the prompt for a thumbnail and relabels the control
       to `Edit` — the file name is not shown, and neither is any text still
       asking for a photo that has already been picked. */
    it('switches to the chosen state once an accepted photo arrives', async () => {
      const { user } = renderForm();

      expect(screen.getByTestId('personalize-photo-button')).toHaveTextContent('Select photos');

      await user.upload(uploadInput(), imageFile('lion.png'));

      expect(screen.queryByText('Choose and upload photo')).toBeNull();

      /* Scoped to the row: the name dropdown's own placeholder is also
         "Select...", so a document-wide query would match that instead and pass
         no matter what this row renders. */
      const row = screen.getByTestId('personalize-photo-row');
      expect(within(row).queryByText('Select...')).toBeNull();
      /* The thumbnail is what stands in for the prompt. */
      expect(row.querySelector('img')).toBeInTheDocument();
      expect(screen.getByTestId('personalize-photo-button')).toHaveTextContent('Edit');
    });

    /* `Edit` reopens the picker rather than removing the photo, so the row
       stays in its chosen state after a click. */
    it('keeps the chosen state when Edit is clicked', async () => {
      const { user } = renderForm();

      await user.upload(uploadInput(), imageFile('lion.png'));
      await user.click(screen.getByTestId('personalize-photo-button'));

      expect(screen.getByTestId('personalize-photo-button')).toHaveTextContent('Edit');
      expect(screen.queryByText('Choose and upload photo')).toBeNull();
    });

    /* The preview must reject exactly what the real upload path rejects, or it
       would promise the buyer something the storefront refuses.

       Dispatched directly rather than through `user.upload`, which honours the
       input's `accept` and would drop the file before the handler ever saw it.
       A real browser lets one through the same way — via drag-and-drop, or an
       OS picker switched to "All files". */
    it('rejects a file of an unsupported type', async () => {
      renderForm();

      await dropFile(uploadInput(), imageFile('notes.pdf', 'application/pdf'));

      expect(screen.getByRole('alert')).toHaveTextContent(/PNG and JPG/);
      expect(screen.getByText('Choose and upload photo')).toBeInTheDocument();
    });

    it('rejects a file over the size limit', async () => {
      const { user } = renderForm();

      // MAX_FILE_SIZE_MB is 5. Accepted type, so the picker itself allows it.
      await user.upload(uploadInput(), imageFile('huge.png', 'image/png', 6 * 1024 * 1024));

      expect(screen.getByRole('alert')).toHaveTextContent(/5MB/);
    });

    /* The design offers no remove control — `Edit` replaces the photo instead,
       so a second pick swaps the artwork without passing through the empty
       state. */
    it('replaces the photo when a second one is chosen', async () => {
      const { user } = renderForm();

      await user.upload(uploadInput(), imageFile('lion.png'));
      await user.upload(uploadInput(), imageFile('cubs.png'));

      expect(screen.getByTestId('personalize-photo-button')).toHaveTextContent('Edit');
      expect(screen.queryByText('Choose and upload photo')).toBeNull();
    });

    it('clears a previous error once an accepted photo arrives', async () => {
      const { user } = renderForm();

      await dropFile(uploadInput(), imageFile('notes.pdf', 'application/pdf'));
      expect(screen.getByRole('alert')).toBeInTheDocument();

      await user.upload(uploadInput(), imageFile('lion.png'));
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });
});
