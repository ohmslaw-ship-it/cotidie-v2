import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

import { isEditableTarget, isProseMirrorRoot } from '@/lib/editing-target';

describe('global shortcut guards', () => {
  let input: HTMLInputElement;
  let pm: HTMLDivElement;

  beforeEach(() => {
    input = document.createElement('input');
    document.body.appendChild(input);
    pm = document.createElement('div');
    pm.className = 'ProseMirror';
    pm.contentEditable = 'true';
    document.body.appendChild(pm);
  });

  afterEach(() => {
    input.remove();
    pm.remove();
  });

  it('treats ProseMirror as editable for bracket guards', () => {
    expect(isProseMirrorRoot(pm)).toBe(true);
    expect(isEditableTarget(pm) || isProseMirrorRoot(pm)).toBe(true);
  });

  it('handler skips space shortcuts when target is contenteditable', () => {
    const prevSpace = vi.fn();
    const nextSpace = vi.fn();

    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      const typing = isEditableTarget(e.target) || isProseMirrorRoot(e.target);
      if (!meta && typing) return;
      if (e.key === ']') {
        e.preventDefault();
        nextSpace();
      }
      if (e.key === '[') {
        e.preventDefault();
        prevSpace();
      }
    };

    window.addEventListener('keydown', onKey);
    pm.dispatchEvent(new KeyboardEvent('keydown', { key: '[', bubbles: true }));
    pm.dispatchEvent(new KeyboardEvent('keydown', { key: ']', bubbles: true }));
    window.removeEventListener('keydown', onKey);

    expect(prevSpace).not.toHaveBeenCalled();
    expect(nextSpace).not.toHaveBeenCalled();
  });
});