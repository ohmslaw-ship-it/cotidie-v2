import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useUiStore } from '@/app/ui-store';
import { clearAllData } from '@/data/backup';
import { db } from '@/data/db';
import { entriesRepo } from '@/data/repos/entries';
import { spacesRepo } from '@/data/repos/spaces';
import { getTabClientId } from '@/lib/tab-client';
import { JournalPage } from '@/features/journal/JournalPage';
let lastBodyByKey: Record<string, string> = {};

vi.mock('@/features/journal/JournalEditor', () => ({
  JournalEditor: ({
    sessionKey,
    title,
    content,
    onTitleChange,
    onDocChange,
  }: {
    sessionKey: string;
    title: string;
    content: unknown;
    onTitleChange: (t: string) => void;
    onDocChange: (json: unknown) => void;
  }) => {
    const text =
      (content as { content?: { content?: { text?: string }[] }[] })?.content?.[0]?.content?.[0]
        ?.text ?? '';
    return (
      <div data-testid="journal-editor" data-session-key={sessionKey} data-body={text}>
        <input
          data-testid="title"
          aria-label="title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
        />
        <button
          type="button"
          data-testid="type-body"
          onClick={() => {
            const body = `Only ${sessionKey}`;
            lastBodyByKey[sessionKey] = body;
            onDocChange({
              type: 'doc',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: body }] }],
            });
          }}
        >
          Type
        </button>
      </div>
    );
  },
}));

async function setupSpace() {
  const space = await spacesRepo.create({ name: 'Life', icon: '☼', color: '#6b9fff', order: 0 });
  useUiStore.getState().setSpace(0, [space.id]);
  return space;
}

beforeEach(async () => {
  await clearAllData();
  getTabClientId();
  lastBodyByKey = {};
});

describe('journal calendar navigation', () => {
  it('clicking an empty calendar date clears body and saves only to that date', async () => {
    const space = await setupSpace();
    const dayA = '2027-04-10';
    const dayB = '2027-04-11';
    await entriesRepo.saveDailySession(space.id, dayA, {
      entryId: null,
      title: 'Day A',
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
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByTestId('title')).toHaveValue('Day A'));
    fireEvent.click(screen.getByTestId('type-body'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });

    const calendarDay = await screen.findByRole('button', { name: '11' });
    fireEvent.click(calendarDay);

    await waitFor(() =>
      expect(screen.getByTestId('journal-editor')).toHaveAttribute(
        'data-session-key',
        `${space.id}:daily:${dayB}`,
      ),
    );

    expect(screen.getByTestId('journal-editor').getAttribute('data-body') ?? '').toBe('');

    fireEvent.click(screen.getByTestId('type-body'));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700));
    });

    const a = await entriesRepo.getDaily(space.id, dayA);
    const b = await entriesRepo.getDaily(space.id, dayB);
    expect(a?.plainText).toContain(`Only ${space.id}:daily:${dayA}`);
    expect(b?.plainText).toContain(`Only ${space.id}:daily:${dayB}`);
    expect(a?.plainText).not.toContain(dayB);
    expect(b?.plainText).not.toContain(dayA);
    expect(await db.entries.count()).toBe(2);
  });
});