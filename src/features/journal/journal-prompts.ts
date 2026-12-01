export const JOURNAL_PROMPTS = [
  'What drained you today?',
  'What are you grateful for?',
  'What would make tomorrow great?',
  'What did you learn today?',
  'Who mattered to you today?',
  'What are you avoiding?',
  'What felt effortless today?',
] as const;

export const DEFAULT_JOURNAL_TEMPLATES: Record<
  'daily' | 'weekly' | 'gratitude',
  { name: string; content: Record<string, unknown> }
> = {
  daily: {
    name: 'Daily',
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Highlights' }] },
        { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] }] },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Notes' }] },
        { type: 'paragraph' },
      ],
    },
  },
  weekly: {
    name: 'Weekly review',
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Wins' }] },
        { type: 'paragraph' },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Drains' }] },
        { type: 'paragraph' },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'One thing next week' }] },
        { type: 'paragraph' },
      ],
    },
  },
  gratitude: {
    name: 'Gratitude',
    content: {
      type: 'doc',
      content: [
        { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Three things I appreciate today:' }] }] },
        { type: 'orderedList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }, { type: 'listItem', content: [{ type: 'paragraph' }] }, { type: 'listItem', content: [{ type: 'paragraph' }] }] },
      ],
    },
  },
};