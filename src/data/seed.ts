import { db } from './db';
import { newId, nowIso, todayYmd } from './ids';
import { docPlainText } from './plain-text';
import type { Entry, Habit, HabitLog, Link, Note, Project, Space, Tag, Task } from './types';
import { clearAllData } from './backup';
import { rebuildSearchIndex } from './search';

const JOURNAL_TITLES = [
  'Morning pages',
  'Evening reflection',
  'What went well',
  'Friction log',
  'Small wins',
  'Energy check-in',
];

const NOTE_TITLES = [
  'Interview prep checklist',
  'Grocery staples',
  'Book quotes',
  'Stretch routine',
  'Portfolio tweaks',
  'Networking targets',
];

const TASK_TITLES = [
  'Review calendar',
  'Reply to recruiter',
  'Update resume',
  'Gym session',
  'Deep work block',
  'Weekly planning',
  'Read for 30 minutes',
  'Water plants',
];

const MOODS = [1, 2, 3, 4, 5, 3, 4, 2, 5, 4] as const;

function tipTapParagraph(text: string) {
  return {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
  };
}

function linkKey(fromType: Link['fromType'], fromId: string, toType: Link['toType'], toId: string) {
  return `${fromType}:${fromId}->${toType}:${toId}`;
}

function generateSampleLinks(
  entries: Entry[],
  notes: Note[],
  tasks: Task[],
  projects: Project[],
): Link[] {
  const links: Link[] = [];
  const seen = new Set<string>();
  const add = (
    fromType: Link['fromType'],
    fromId: string,
    toType: Link['toType'],
    toId: string,
  ) => {
    const k = linkKey(fromType, fromId, toType, toId);
    if (seen.has(k) || fromId === toId) return;
    seen.add(k);
    links.push({
      id: newId(),
      fromType,
      fromId,
      toType,
      toId,
      createdAt: nowIso(),
    });
  };

  for (let i = 0; i < entries.length && links.length < 45; i++) {
    const e = entries[i]!;
    const n = notes[i % notes.length]!;
    add('entry', e.id, 'note', n.id);
  }
  for (let i = 0; i < notes.length && links.length < 90; i++) {
    const n = notes[i]!;
    const t = tasks[i % tasks.length]!;
    add('note', n.id, 'task', t.id);
    if (i % 2 === 0) {
      const p = projects[i % projects.length]!;
      add('note', n.id, 'project', p.id);
    }
  }
  for (let i = 0; i < tasks.length && links.length < 130; i++) {
    const t = tasks[i]!;
    if (t.projectId) add('task', t.id, 'project', t.projectId);
    const e = entries[i % entries.length]!;
    if (i % 3 === 0) add('task', t.id, 'entry', e.id);
    const n = notes[(i + 7) % notes.length]!;
    if (i % 5 === 0) add('task', t.id, 'note', n.id);
  }
  for (let i = 0; i < projects.length; i++) {
    for (let j = 0; j < 8 && links.length < 155; j++) {
      const n = notes[(i * 3 + j) % notes.length]!;
      add('project', projects[i]!.id, 'note', n.id);
    }
  }
  return links.slice(0, 150);
}

function weaveWikilinks(notes: Note[], tasks: Task[], projects: Project[]): void {
  const titles = [
    ...notes.map((n) => n.title),
    ...tasks.map((t) => t.title),
    ...projects.map((p) => p.name),
  ];
  for (let i = 0; i < notes.length; i++) {
    const refA = titles[(i + 3) % titles.length]!;
    const refB = titles[(i + 11) % titles.length]!;
    const extra = ` Links: [[${refA}]] and [[${refB}]].`;
    const body = `${notes[i]!.plainText}${extra}`;
    notes[i]!.content = tipTapParagraph(body);
    notes[i]!.plainText = docPlainText(notes[i]!.content, notes[i]!.title);
  }
}

function addDays(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y!, m! - 1, d!);
  dt.setDate(dt.getDate() + delta);
  return todayYmd(dt);
}

function stampPair() {
  const t = nowIso();
  return { createdAt: t, updatedAt: t };
}

async function ensureTags(names: string[]): Promise<Tag[]> {
  const out: Tag[] = [];
  for (const name of names) {
    const lower = name.toLowerCase();
    let row = await db.tags.where('name').equals(lower).first();
    if (!row) {
      row = { id: newId(), name: lower, color: '#888', createdAt: nowIso() };
      await db.tags.add(row);
    }
    out.push(row);
  }
  return out;
}

export type SeedOptions = { days: number; stress?: boolean };

export async function generateSampleData(opts: SeedOptions): Promise<void> {
  if (opts.stress) {
    await generateStressData();
    return;
  }

  await clearAllData();

  const lifeId = newId();
  const jobsId = newId();
  const bodyId = newId();
  const spaces: Space[] = [
    { id: lifeId, name: 'Life', icon: '☼', color: '#6b9fff', order: 0, archivedAt: null, ...stampPair() },
    { id: jobsId, name: 'Job hunt', icon: '◆', color: '#f4a261', order: 1, archivedAt: null, ...stampPair() },
    { id: bodyId, name: 'Body', icon: '♥', color: '#e76f7a', order: 2, archivedAt: null, ...stampPair() },
  ];

  const tags = await ensureTags(['health', 'work', 'focus', 'learning', 'personal']);

  const entries: Entry[] = [];
  const today = todayYmd();
  const start = addDays(today, -(opts.days - 1));
  const spaceIds = [lifeId, jobsId, bodyId];

  for (let i = 0; i < opts.days; i++) {
    const date = addDays(start, i);
    for (const spaceId of spaceIds) {
      if (Math.random() < 0.12) continue;
      const title = JOURNAL_TITLES[i % JOURNAL_TITLES.length]!;
      const body =
        date === today
          ? `Morning walk at Pashan lake, then gym and water intake on track. Reflection for ${date}: mood logged; small steps forward.`
          : `Reflection for ${date}. Mood tracked; walk, gym, and hydration notes when relevant.`;
      const content = tipTapParagraph(body);
      entries.push({
        id: newId(),
        spaceId,
        date,
        kind: 'daily',
        title,
        content,
        plainText: docPlainText(content, title),
        mood: MOODS[i % MOODS.length] ?? 3,
        tags: [tags[i % tags.length]!.name],
        deletedAt: null,
        ...stampPair(),
      });
    }
  }

  for (const spaceId of spaceIds) {
    if (entries.some((e) => e.spaceId === spaceId && e.date === today && e.kind === 'daily')) continue;
    const title = 'Morning pages';
    const body =
      'What matters today? Walk, gym, and water are on the list. Small wins compound.';
    const content = tipTapParagraph(body);
    entries.push({
      id: newId(),
      spaceId,
      date: today,
      kind: 'daily',
      title,
      content,
      plainText: docPlainText(content, title),
      mood: 4,
      tags: [tags[0]!.name],
      deletedAt: null,
      ...stampPair(),
    });
  }

  const notes: Note[] = [];
  for (let n = 0; n < 40; n++) {
    const spaceId = spaceIds[n % spaceIds.length]!;
    const title = NOTE_TITLES[n % NOTE_TITLES.length]!;
    const content = tipTapParagraph(
      `Note body ${n + 1}: ideas about walk routes, gym programming, and water goals. [[${NOTE_TITLES[(n + 2) % NOTE_TITLES.length]}]].`,
    );
    notes.push({
      id: newId(),
      spaceId,
      title,
      content,
      plainText: docPlainText(content, title),
      tags: n % 3 === 0 ? [tags[1]!.name] : [],
      pinned: n < 6,
      deletedAt: null,
      ...stampPair(),
    });
  }

  const projects: Project[] = [
    { id: newId(), spaceId: lifeId, name: 'Cotidie v2', color: '#6b9fff', status: 'active', deletedAt: null, ...stampPair() },
    { id: newId(), spaceId: jobsId, name: 'Razorpay APM', color: '#f4a261', status: 'active', deletedAt: null, ...stampPair() },
    { id: newId(), spaceId: bodyId, name: 'Strength block', color: '#e76f7a', status: 'active', deletedAt: null, ...stampPair() },
    { id: newId(), spaceId: lifeId, name: 'Reading queue', color: '#9b8cff', status: 'paused', deletedAt: null, ...stampPair() },
  ];

  const tasks: Task[] = [];
  const statuses = ['todo', 'doing', 'done'] as const;
  for (let t = 0; t < 120; t++) {
    const spaceId = spaceIds[t % spaceIds.length]!;
    const status = statuses[t % statuses.length]!;
    const due = t % 9 === 0 ? today : addDays(today, (t % 14) - 3);
    const times = ['07:00', '10:00', '12:30', '14:00', '16:00', '18:30', '21:30'] as const;
    tasks.push({
      id: newId(),
      spaceId,
      title: TASK_TITLES[t % TASK_TITLES.length]!,
      notes:
        'Auto-generated task — gym, walk, and water reminders are searchable in notes and journal.',
      status,
      priority: t % 4,
      dueDate: t % 5 === 0 ? null : due,
      dueTime: due === today && t % 3 !== 0 ? times[t % times.length]! : t % 7 === 0 ? '10:00' : null,
      doneAt: status === 'done' ? nowIso() : null,
      projectId: t % 4 === 0 ? projects[t % projects.length]!.id : null,
      order: t,
      tags: t % 6 === 0 ? [tags[2]!.name] : [],
      deletedAt: null,
      ...stampPair(),
    });
  }

  const habits: Habit[] = [
    { id: newId(), spaceId: lifeId, name: 'Journal', icon: '✎', schedule: { type: 'daily' }, target: 1, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: bodyId, name: 'Workout', icon: '♥', schedule: { type: 'weekly', days: [1, 3, 5] }, target: 1, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: bodyId, name: 'Steps', icon: '◎', schedule: { type: 'daily' }, target: 8000, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: lifeId, name: 'Read', icon: '❖', schedule: { type: 'xPerWeek', n: 4 }, target: 30, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: jobsId, name: 'Applications', icon: '◆', schedule: { type: 'weekly', days: [1, 2, 4] }, target: 2, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: lifeId, name: 'Meditate', icon: '◐', schedule: { type: 'daily' }, target: 1, archivedAt: null, ...stampPair() },
  ];

  const habitLogs: HabitLog[] = [];
  for (const h of habits) {
    for (let d = 0; d < Math.min(opts.days, 60); d++) {
      const date = addDays(today, -d);
      if (Math.random() < 0.25) continue;
      habitLogs.push({
        id: newId(),
        habitId: h.id,
        date,
        value: h.target,
        createdAt: nowIso(),
      });
    }
  }

  weaveWikilinks(notes, tasks, projects);
  const links = generateSampleLinks(entries, notes, tasks, projects);

  await db.transaction(
    'rw',
    [db.spaces, db.entries, db.notes, db.tasks, db.projects, db.habits, db.habitLogs, db.links],
    async () => {
      for (const s of spaces) await db.spaces.put(s);
      await db.entries.bulkPut(entries);
      await db.notes.bulkPut(notes);
      await db.tasks.bulkPut(tasks);
      await db.projects.bulkPut(projects);
      await db.habits.bulkPut(habits);
      await db.habitLogs.bulkPut(habitLogs);
      await db.links.bulkPut(links);
    },
  );

  await rebuildSearchIndex();
}

async function generateStressData(): Promise<void> {
  await clearAllData();
  const spaceId = newId();
  const space: Space = {
    id: spaceId,
    name: 'Stress',
    icon: '⚡',
    color: '#888',
    order: 0,
    archivedAt: null,
    ...stampPair(),
  };
  await db.spaces.add(space);

  const BATCH = 500;
  const stamp = stampPair();

  async function bulkEntries(total: number) {
    for (let offset = 0; offset < total; offset += BATCH) {
      const chunk: Entry[] = [];
      for (let i = offset; i < Math.min(offset + BATCH, total); i++) {
        const title = `Entry ${i}`;
        const content = tipTapParagraph(`Stress entry body ${i} with searchable keywords and tags.`);
        chunk.push({
          id: newId(),
          spaceId,
          date: addDays(todayYmd(), -(i % 365)),
          kind: 'free',
          title,
          content,
          plainText: docPlainText(content, title),
          mood: (i % 5) + 1,
          tags: i % 3 === 0 ? ['stress'] : [],
          deletedAt: null,
          ...stamp,
        });
      }
      await db.entries.bulkPut(chunk);
      await yieldToMain();
    }
  }

  async function bulkNotes(total: number) {
    for (let offset = 0; offset < total; offset += BATCH) {
      const chunk: Note[] = [];
      for (let i = offset; i < Math.min(offset + BATCH, total); i++) {
        const title = `Note ${i}`;
        const content = tipTapParagraph(`Note stress ${i}`);
        chunk.push({
          id: newId(),
          spaceId,
          title,
          content,
          plainText: docPlainText(content, title),
          tags: [],
          pinned: false,
          deletedAt: null,
          ...stamp,
        });
      }
      await db.notes.bulkPut(chunk);
      await yieldToMain();
    }
  }

  async function bulkTasks(total: number) {
    for (let offset = 0; offset < total; offset += BATCH) {
      const chunk: Task[] = [];
      for (let i = offset; i < Math.min(offset + BATCH, total); i++) {
        chunk.push({
          id: newId(),
          spaceId,
          title: `Task ${i}`,
          notes: `Stress task notes ${i}`,
          status: i % 3 === 0 ? 'done' : 'todo',
          priority: i % 4,
          dueDate: addDays(todayYmd(), i % 30),
          dueTime: null,
          doneAt: i % 3 === 0 ? nowIso() : null,
          projectId: null,
          order: i,
          tags: [],
          deletedAt: null,
          ...stamp,
        });
      }
      await db.tasks.bulkPut(chunk);
      await yieldToMain();
    }
  }

  await bulkEntries(10_000);
  await bulkNotes(5_000);
  await bulkTasks(5_000);
  await rebuildSearchIndex();
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}