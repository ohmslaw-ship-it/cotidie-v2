import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import type { Entry } from '@/data/types';
import { JournalEntryList } from '@/features/journal/JournalEntryList';

function makeEntry(i: number): Entry {
  return {
    id: `e${i}`,
    spaceId: 's1',
    date: `2025-01-${String((i % 28) + 1).padStart(2, '0')}`,
    kind: 'daily',
    title: `Entry ${i}`,
    content: null,
    plainText: `words ${i}`,
    mood: null,
    energy: null,
    tags: [],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    deletedAt: null,
    clientId: '',
    rev: 0,
  };
}

describe('JournalEntryList virtualization', () => {
  it('renders 10k entries without throwing', () => {
    const entries = Array.from({ length: 10_000 }, (_, i) => makeEntry(i));
    const { container } = render(
      <MemoryRouter>
        <div id="scroll-host" style={{ height: 320, overflow: 'auto' }}>
          <JournalEntryList
            entries={entries}
            filter={{ query: '', tag: null, mood: null, from: null, to: null }}
            onNavigate={() => {}}
          />
        </div>
      </MemoryRouter>,
    );
    const inner = container.querySelector('[style*="520000px"]');
    expect(inner).toBeTruthy();
  });
});