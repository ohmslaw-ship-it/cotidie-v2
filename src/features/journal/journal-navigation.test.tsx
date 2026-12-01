import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useUiStore } from '@/app/ui-store';
import { clearAllData } from '@/data/backup';
import { db } from '@/data/db';
import { entriesRepo } from '@/data/repos/entries';
import { spacesRepo } from '@/data/repos/spaces';
import { getTabClientId } from '@/lib/tab-client';
import { JournalPage } from '@/features/journal/JournalPage';

vi.mock('@/features/journal/JournalEditor', () => ({
  JournalEditor: ({
    sessionKey,
    title,
    onTitleChange,
    onDocChange,
  }: {
    sessionKey: string;
    title: string;
    onTitleChange: (t: string) => void;
    onDocChange: (json: unknown) => void;
  }) => (
    <div data-testid="journal-editor" data-session-key={sessionKey}>
      <input
        data-testid="title"
        aria-label="title"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
      />
      <button
        type="button"
        data-testid="type-body"
        onClick={() =>
          onDocChange({
            type: 'doc',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: `Body for ${sessionKey}` }] }],
          })
        }
      >
        Type
      </button>
    </div>
  ),
}));

function Nav({ to }: { to: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" data-testid="go" onClick={() => navigate(to)}>
      Go
    </button>
  );
}

async function setupSpace() {
  const space = await spacesRepo.create({ name: 'Life', icon: '☼', color: '#6b9fff', order: 0 });
  useUiStore.getState().setSpace(0, [space.id]);
  return space;
}

beforeEach(async () => {
  await clearAllData();
  getTabClientId();
});

describe('journal navigation binding', () => {
  it('flushes day A then shows empty editor on empty day B', async () => {
    const space = await setupSpace();
    const dayA = '2027-03-10';
    const dayB = '2027-03-11';
    await entriesRepo.saveDailySession(space.id, dayA, {
      entryId: null,
      title: 'Day A title',
      content: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Original A' }] }],
      },
      mood: null,
      energy: null,
      tags: [],
    });

    render(
      <MemoryRouter initialEntries={[`/journal/${dayA}`]}>
        <Routes>
          <Route path="/journal/:date" element={<JournalPage />} />
        </Routes>
        <Nav to={`/journal/${dayB}`} />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByTestId('journal-editor')).toHaveAttribute(
        'data-session-key',
        `${space.id}:daily:${dayA}`,
      ),
    );
    await waitFor(() => expect(screen.getByTestId('title')).toHaveValue('Day A title'));

    fireEvent.click(screen.getByTestId('type-body'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });

    const aBefore = await entriesRepo.getDaily(space.id, dayA);
    expect(aBefore?.plainText).toContain('Body for');

    fireEvent.click(screen.getByTestId('go'));

    await waitFor(() =>
      expect(screen.getByTestId('journal-editor')).toHaveAttribute('data-session-key', `${space.id}:daily:${dayB}`),
    );
    expect(screen.getByTestId('title')).toHaveValue('');

    const aAfter = await entriesRepo.getDaily(space.id, dayA);
    expect(aAfter?.plainText).toContain('Body for');
    expect(await db.entries.count()).toBe(1);

    fireEvent.click(screen.getByTestId('type-body'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });

    expect(await db.entries.count()).toBe(2);
    const b = await entriesRepo.getDaily(space.id, dayB);
    expect(b?.plainText).toContain('Body for');
    expect(aAfter?.plainText).toContain('Body for');
  });
});