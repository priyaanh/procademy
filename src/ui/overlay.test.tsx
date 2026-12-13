import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { Dialog, Sheet } from './overlay.tsx';

beforeAll(() => {
  // jsdom has <dialog> but not its methods: open and close it as a browser does, close firing the close event
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});

function MoreSheet() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        More
      </button>
      <Sheet id="more" label="More pages" open={open} onClose={() => setOpen(false)}>
        <a href="#/help">Help</a>
        <a href="#/settings">Settings</a>
      </Sheet>
    </>
  );
}

describe('Sheet', () => {
  test('hidden until opened, then focus moves to its first link', async () => {
    render(<MoreSheet />);
    expect(screen.queryByRole('navigation', { name: 'More pages' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByRole('navigation', { name: 'More pages' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Help' })).toHaveFocus();
    expect(document.body).toHaveClass('more-open');
  });

  test('Esc closes it and puts focus back on what opened it', async () => {
    render(<MoreSheet />);
    const more = screen.getByRole('button', { name: 'More' });
    await userEvent.click(more);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'More pages' })).not.toBeInTheDocument();
    expect(more).toHaveFocus();
    expect(document.body).not.toHaveClass('more-open');
  });

  test('following a link closes it', async () => {
    render(<MoreSheet />);
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(screen.queryByRole('navigation', { name: 'More pages' })).not.toBeInTheDocument();
  });
});

describe('Dialog', () => {
  function Shortcuts({ onClose }: { onClose?: () => void }) {
    const [open, setOpen] = useState(true);
    return (
      <Dialog
        open={open}
        title="Keyboard shortcuts"
        onClose={() => {
          setOpen(false);
          onClose?.();
        }}
      >
        <p>Press ? to see this list.</p>
      </Dialog>
    );
  }

  test('an open dialog is named by its heading', () => {
    render(<Shortcuts />);
    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(dialog).toHaveTextContent('Press ? to see this list.');
  });

  test('the close button closes it and tells the page', async () => {
    const onClose = vi.fn();
    render(<Shortcuts onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('without a heading, its label names it', () => {
    render(
      <Dialog open label="A larger picture" wide onClose={() => {}}>
        <p>picture</p>
      </Dialog>,
    );
    expect(screen.getByRole('dialog', { name: 'A larger picture' })).toHaveClass('zoom-dlg');
  });
});
