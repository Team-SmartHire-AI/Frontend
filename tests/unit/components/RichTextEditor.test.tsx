import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RichTextEditor } from '../../../src/components/ui';
import {
  isRichTextEmpty,
  sanitizeRichTextHtml,
} from '../../../src/utils/richText';

describe('RichTextEditor', () => {
  it('renders all required toolbar controls and text style options', async () => {
    const user = userEvent.setup();
    render(
      <RichTextEditor
        id="about-editor"
        label="About company"
        value=""
        onChange={vi.fn()}
      />
    );

    expect(screen.getByRole('toolbar', { name: 'Text formatting' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bold' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Italic' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Underline' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Strikethrough' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Bullet list' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Numbered list' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Text style' }));

    expect(screen.getByRole('option', { name: 'Normal text' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Small text' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Heading 1' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Heading 2' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Heading 3' })).toBeInTheDocument();
  });

  it('sanitizes HTML and detects empty/whitespace-only rich text', () => {
    expect(isRichTextEmpty('')).toBe(true);
    expect(isRichTextEmpty('<p><br></p>')).toBe(true);
    expect(isRichTextEmpty('<p>   &nbsp;  </p>')).toBe(true);
    expect(isRichTextEmpty('<p>Hello</p>')).toBe(false);

    const dirty =
      '<h1>Title</h1><p><strong>Bold</strong> <small class="ql-small-text">Small</small></p><script>evil()</script>';
    const clean = sanitizeRichTextHtml(dirty);
    expect(clean).toContain('<h1>Title</h1>');
    expect(clean).toContain('<small class="ql-small-text">Small</small>');
    expect(clean).not.toContain('<script>');
  });
});
