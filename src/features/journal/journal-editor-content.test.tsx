import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JournalEditor } from '@/features/journal/JournalEditor';

vi.mock('@/data/search', () => ({
  search: vi.fn(async () => []),
}));

vi.mock('@/data/repos/settings', () => ({
  settingsRepo: { get: vi.fn(async () => null) },
}));

vi.mock('@/data/repos/assets', () => ({
  assetsRepo: { createFromBlob: vi.fn() },
  assetObjectUrl: vi.fn(),
}));

vi.mock('@/data/repos/notes', () => ({
  notesRepo: { create: vi.fn() },
}));

const storedDoc = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [{ type: 'text', text: 'Stored journal body from Dexie.' }],
    },
  ],
};

describe('JournalEditor content', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads stored content into the editor after mount', async () => {
    const onDocChange = vi.fn();
    const { rerender } = render(
      <JournalEditor
        sessionKey="space:daily:2026-06-01"
        spaceId="space"
        journalDate="2026-06-01"
        title="Entry"
        content={null}
        editable
        onTitleChange={() => {}}
        onDocChange={onDocChange}
      />,
    );

    rerender(
      <JournalEditor
        sessionKey="space:daily:2026-06-01"
        spaceId="space"
        journalDate="2026-06-01"
        title="Entry"
        content={storedDoc}
        editable
        onTitleChange={() => {}}
        onDocChange={onDocChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Stored journal body from Dexie.')).toBeInTheDocument();
    });
  });
});