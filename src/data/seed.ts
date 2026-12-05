import { db } from './db';
import { newId, nowIso, todayYmd } from './ids';
import { docPlainText } from './plain-text';
import { richJournalDoc, tipTapDocFromBlocks, heading, inlineFromMarkdownish } from './tiptap-doc';
import type { Entry, Habit, HabitLog, Link, Note, Project, Space, Tag, Task } from './types';
import { clearAllData } from './backup';
import { rebuildSearchIndex } from './search';
import { BODY_TASKS, JOBS_TASKS, LIFE_TASKS } from './seed-task-pool';

type SpaceKey = 'life' | 'jobs' | 'body';

const MOODS = [1, 2, 3, 4, 5, 3, 4, 2, 5, 4] as const;

const NOTE_CATALOG: { title: string; body: string; space: SpaceKey }[] = [
  {
    title: 'Razorpay APM — role notes',
    space: 'jobs',
    body: 'Payments experience team. Checkout drop-off metrics, UPI success rates. Follow up with [[Interview prep checklist]].',
  },
  {
    title: 'Interview prep checklist',
    space: 'jobs',
    body: 'CIRCLES for product sense. Estimate: UPI txns in Pune per day. Mock with [[Aditi Kulkarni]] at 16:00.',
  },
  {
    title: 'Inspired — Marty Cagan',
    space: 'life',
    body: 'Ch. 7 discovery habits. Tie to [[Cotidie v2]] — journal must feel like a journal, not a form.',
  },
  {
    title: 'Gold’s Gym Baner',
    space: 'body',
    body: 'Bench 62.5 kg × 3×6. Incline DB press. Sauna if time. Track in [[Strength block]].',
  },
  {
    title: 'Aai & Baba lunch',
    space: 'life',
    body: 'Baner home, 14:00. Pick up kothimbir from Mandai on the way.',
  },
  {
    title: 'Portfolio v3 — deploy checklist',
    space: 'jobs',
    body: 'Hero case study, motion pass, Vercel preview. Ship before Saturday.',
  },
  {
    title: 'Pashan lake loop',
    space: 'body',
    body: 'Evening walk ~45 min. Target 8k steps for the day.',
  },
  {
    title: 'Swiggy take-home',
    space: 'jobs',
    body: 'Metrics framing — lead with the user, not the metric. Due Tuesday.',
  },
  {
    title: 'CRED referral — Rohan',
    space: 'jobs',
    body: 'Call tonight 20:00. Ask about APM loop and team size.',
  },
  {
    title: 'Reading queue — Q4',
    space: 'life',
    body: 'Inspired (in progress), Atomic Habits (paused), The Design of Everyday Things.',
  },
];

const JOURNAL_BY_SPACE: Record<
  SpaceKey,
  { titles: string[]; bodies: string[] }
> = {
  life: {
    titles: [
      'What drained you today?',
      'Small win before lunch',
      'Sunday reset',
      'Evening wind-down',
      'Morning intention',
      'Midweek check-in',
      'Grateful for small things',
      'Quiet hour',
      'Calls & connections',
      'Creative block',
    ],
    bodies: [
      'Woke before the alarm for once. Poha with chai, then a slow morning read. The Meesho rejection still stings — logged it and moved on.\n\nLunch with Aai & Baba was the highlight. Walk at Pashan lake at 18:30 — air felt clear after last week’s haze.',
      'Kept Cotidie scope tight: typography and Today tiles only. No new features creeping in.\n\n[[Inspired — Marty Cagan]] after dinner — ch. 7 on discovery.',
      'Long call with Darshan about the Figma plugin. Brain full. Early bed.',
      'Pay Airtel bill, tidy desk. Grateful for a quiet Pune evening.',
      'Rain on the tin roof — rare for Pune. Stayed in, read, journaled without guilt.',
      'Portfolio tweaks felt endless; set a 45-minute timer and stopped on time.',
      'Walked to Mandai for kothimbir; bumped into an old college friend.',
      'Energy low until the lake walk. Note to self: movement before meetings.',
      'Felt scattered — wrote three priorities on paper and stuck to them.',
      'Family WhatsApp was noisy; muted for an hour. Peace returned quickly.',
    ],
  },
  jobs: {
    titles: [
      'Pipeline check-in',
      'After the mock',
      'Application batch',
      'Cover letter sprint',
      'Metrics practice',
      'Portfolio polish',
      'Referral follow-up',
      'Rejection processing',
      'Offer math',
      'Networking nudge',
    ],
    bodies: [
      'Razorpay APM due today — rewrote the opening para three times. [[Razorpay APM — role notes]] is the anchor doc.\n\nGroww round 2 on Thursday; need a payments teardown example.',
      'Aditi’s mock was sharp — I jumped to solutions too fast. Note for next time: pause, ask clarifying questions.',
      'Six roles active. Two interviewing. Response rate still low; portfolio deploy matters.',
      'Swiggy take-home outline done; still need the success metric story.',
      'Compared checkout flows — Razorpay vs CRED. Screenshots in portfolio draft.',
      'Kunal shared recruiter intel; updated target list with three Pune roles.',
      'Meesho rejection stung less than last week. Wrote what I learned anyway.',
      'Practice estimation: rides in Pune per day. Off by 4× — good to know.',
      'LinkedIn post draft half-done; keeping it short this time.',
      'Scheduled two mocks for next week — calendar finally looks like a pipeline.',
    ],
  },
  body: {
    titles: ['Push day', 'Recovery', 'Steps & sleep', 'Legs & lungs', 'Mobility AM', 'Fuel check'],
    bodies: [
      'Bench 62.5 kg — finally moved the weight. OHP felt heavy on set 3. Gold’s was crowded but focused.\n\nHit 6.2k steps; evening walk should close the gap.',
      'Stretching and lots of water. Knee fine after yesterday’s volume.',
      'Sleep 00:50 → 06:20. No alarm. Bed-by-12:30 streak at 2 days.',
      'Leg press PR attempt — stayed conservative. Sauna booked tomorrow.',
      'Skipped gym; 9k steps at Pashan instead. Knee thanked me.',
      'Meal prep Sunday: paneer, dal, roasted veggies. Macros on track.',
    ],
  },
};

function tipTapParagraph(text: string) {
  return {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
  };
}

function tipTapDoc(paragraphs: string[]) {
  return {
    type: 'doc',
    content: paragraphs.map((text) => ({
      type: 'paragraph',
      content: [{ type: 'text', text }],
    })),
  };
}

function spaceKeyForId(spaceId: string, ids: Record<SpaceKey, string>): SpaceKey {
  if (spaceId === ids.jobs) return 'jobs';
  if (spaceId === ids.body) return 'body';
  return 'life';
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

function expandNotes(base: typeof NOTE_CATALOG, spaceIds: Record<SpaceKey, string>): Note[] {
  const notes: Note[] = [];
  const usedTitles = new Set<string>();
  for (let n = 0; n < 40; n++) {
    const src = base[n % base.length]!;
    const spaceId =
      src.space === 'jobs' ? spaceIds.jobs : src.space === 'body' ? spaceIds.body : spaceIds.life;
    let title = src.title;
    if (usedTitles.has(title)) {
      const suffix = src.space === 'jobs' ? ' — notes' : src.space === 'body' ? ' — log' : ' — memo';
      title = `${src.title}${suffix} ${n + 1}`;
    }
    usedTitles.add(title);
    const body = src.body;
    const content = body.includes('\n\n') ? tipTapDoc(body.split('\n\n')) : tipTapParagraph(body);
    notes.push({
      id: newId(),
      spaceId,
      title,
      content,
      plainText: docPlainText(content, title),
      tags: n % 4 === 0 ? ['work'] : n % 5 === 0 ? ['health'] : [],
      pinned: n < 6,
      deletedAt: null,
      ...stampPair(),
    });
  }
  return notes;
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
    { id: lifeId, name: 'Life', icon: 'Sun', color: '#6b9fff', order: 0, archivedAt: null, ...stampPair() },
    { id: jobsId, name: 'Job hunt', icon: 'Briefcase', color: '#f4a261', order: 1, archivedAt: null, ...stampPair() },
    { id: bodyId, name: 'Body', icon: 'Activity', color: '#e76f7a', order: 2, archivedAt: null, ...stampPair() },
  ];

  const tags = await ensureTags(['health', 'work', 'focus', 'learning', 'personal', 'family']);

  const entries: Entry[] = [];
  const today = todayYmd();
  const start = addDays(today, -(opts.days - 1));
  const spaceIds = [lifeId, jobsId, bodyId];
  const spaceMap: Record<SpaceKey, string> = { life: lifeId, jobs: jobsId, body: bodyId };

  for (let i = 0; i < opts.days; i++) {
    const date = addDays(start, i);
    const recent = i >= opts.days - 45;
    for (const spaceId of spaceIds) {
      if (!recent && Math.random() < 0.08) continue;
      const key = spaceKeyForId(spaceId, spaceMap);
      const pack = JOURNAL_BY_SPACE[key];
      const pick = (i * 17 + spaceId.charCodeAt(0) + date.charCodeAt(8)) % 997;
      const title = pack.titles[pick % pack.titles.length]!;
      let body = pack.bodies[(pick + i) % pack.bodies.length]!;
      if (date !== today && Math.random() < 0.35) {
        body = body.split('\n\n')[0] ?? body;
      }
      let content: Entry['content'];
      if (date === today && spaceId === lifeId && i === opts.days - 1) {
        content = richJournalDoc('Slow Sunday, sharp morning', [
          {
            paragraphs: [
              'Woke before the alarm. Poha with chai, then [[Inspired — Marty Cagan]] for twenty minutes.',
            ],
            todos: [
              { text: 'Send Razorpay APM application', checked: false },
              { text: 'Walk at Pashan lake', checked: false },
            ],
            quote: 'Lead with the user, not the funnel. — Aditi',
          },
          {
            heading: 'Body',
            bullets: ['Bench 62.5 kg × 3×6', 'Hit 6.2k steps before dinner'],
          },
        ]);
      } else if (i % 7 === 0) {
        content = tipTapDocFromBlocks([
          heading(2, title),
          { type: 'paragraph', content: inlineFromMarkdownish(body.split('\n\n')[0] ?? body) },
          {
            type: 'taskList',
            content: [
              {
                type: 'taskItem',
                attrs: { checked: i % 2 === 0 },
                content: [{ type: 'paragraph', content: [ { type: 'text', text: 'Review priorities' } ] }],
              },
            ],
          },
        ]);
      } else {
        content = body.includes('\n\n') ? tipTapDoc(body.split('\n\n')) : tipTapParagraph(body);
      }
      entries.push({
        id: newId(),
        spaceId,
        date,
        kind: 'daily',
        title,
        content,
        plainText: docPlainText(content, title),
        mood: MOODS[i % MOODS.length] ?? 3,
        energy: (MOODS[i % MOODS.length] ?? 3) > 3 ? 4 : 3,
        tags: [tags[i % tags.length]!.name],
        clientId: '',
        rev: 0,
        deletedAt: null,
        ...stampPair(),
      });
    }
  }

  for (const key of ['life', 'jobs', 'body'] as const) {
    const spaceId = spaceMap[key];
    if (entries.some((e) => e.spaceId === spaceId && e.date === today && e.kind === 'daily')) continue;
    const pack = JOURNAL_BY_SPACE[key];
    const title = key === 'life' ? 'What drained you today?' : pack.titles[0]!;
    const body = pack.bodies[0]!;
    const content = tipTapDoc(body.split('\n\n'));
    entries.push({
      id: newId(),
      spaceId,
      date: today,
      kind: 'daily',
      title,
      content,
      plainText: docPlainText(content, title),
      mood: key === 'life' ? 4 : 3,
      energy: key === 'life' ? 4 : 3,
      tags: [tags[0]!.name],
      clientId: '',
      rev: 0,
      deletedAt: null,
      ...stampPair(),
    });
  }

  const notes = expandNotes(NOTE_CATALOG, spaceMap);

  const projects: Project[] = [
    { id: newId(), spaceId: lifeId, name: 'Cotidie v2', color: '#6b9fff', status: 'active', deletedAt: null, ...stampPair() },
    { id: newId(), spaceId: jobsId, name: 'Razorpay APM', color: '#f4a261', status: 'active', deletedAt: null, ...stampPair() },
    { id: newId(), spaceId: bodyId, name: 'Strength block', color: '#e76f7a', status: 'active', deletedAt: null, ...stampPair() },
    { id: newId(), spaceId: lifeId, name: 'Reading queue', color: '#9b8cff', status: 'paused', deletedAt: null, ...stampPair() },
  ];

  const tasks: Task[] = [];
  const statuses = ['todo', 'doing', 'done'] as const;
  const times = ['07:00', '10:00', '12:30', '14:00', '16:00', '18:30', '21:30'] as const;
  const poolByKey: Record<SpaceKey, string[]> = {
    life: LIFE_TASKS,
    jobs: JOBS_TASKS,
    body: BODY_TASKS,
  };
  const usedTitlesByDay = new Map<string, Set<string>>();
  const timesUsedByDay = new Map<string, Set<string>>();
  const pickUniqueTitle = (pool: string[], dayScope: string, salt: string): string => {
    let used = usedTitlesByDay.get(dayScope);
    if (!used) {
      used = new Set();
      usedTitlesByDay.set(dayScope, used);
    }
    const seed = `${dayScope}:${salt}`;
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    for (let k = 0; k < pool.length; k++) {
      const title = pool[(h + k) % pool.length]!;
      if (!used.has(title)) {
        used.add(title);
        return title;
      }
    }
    for (let k = 0; k < pool.length; k++) {
      const base = pool[k]!;
      if (!used.has(base)) {
        used.add(base);
        return base;
      }
    }
    const base = pool[h % pool.length]!;
    let n = 2;
    let candidate = base;
    while (used.has(candidate)) {
      candidate = `${base} (${n})`;
      n += 1;
    }
    used.add(candidate);
    return candidate;
  };
  let order = 0;
  for (let dayOffset = 0; dayOffset < opts.days && order < 200; dayOffset++) {
    const due = addDays(start, dayOffset);
    if (due === today) continue;
    for (const spaceId of spaceIds) {
      const key = spaceKeyForId(spaceId, spaceMap);
      const pool = poolByKey[key];
      const dayKey = `${spaceId}:${due}`;
      const titles = [
        pickUniqueTitle(pool, dayKey, 'a'),
        pickUniqueTitle(pool, dayKey, 'b'),
      ];
      for (let ti = 0; ti < titles.length && order < 200; ti++) {
        const title = titles[ti]!;
        const status = statuses[(order + ti) % statuses.length]!;
        let dueTime: string | null = due === today ? times[(order + ti) % times.length]! : null;
        if (dueTime) {
          let usedTimes = timesUsedByDay.get(dayKey);
          if (!usedTimes) {
            usedTimes = new Set();
            timesUsedByDay.set(dayKey, usedTimes);
          }
          while (usedTimes.has(dueTime) && usedTimes.size < times.length) {
            dueTime = times[(order + usedTimes.size) % times.length]!;
          }
          if (usedTimes.has(dueTime)) dueTime = null;
          else usedTimes.add(dueTime);
        }
        const noteHint =
          key === 'jobs'
            ? 'See linked note for bullets.'
            : key === 'body'
              ? 'Baner / Pashan — keep it simple.'
              : 'Family & reading blocks when possible.';
        tasks.push({
          id: newId(),
          spaceId,
          title,
          notes: noteHint,
          status,
          priority: order % 4,
          dueDate: order % 7 === 0 ? null : due,
          dueTime,
          doneAt: status === 'done' ? nowIso() : null,
          projectId: order % 4 === 0 ? projects[order % projects.length]!.id : null,
          order,
          tags: order % 6 === 0 ? [tags[2]!.name] : [],
          deletedAt: null,
          ...stampPair(),
        });
        order += 1;
      }
    }
  }

  const todayTimes = ['07:00', '10:00', '12:30', '14:00', '16:00', '18:30', '21:30'] as const;
  for (const spaceId of spaceIds) {
    const key = spaceKeyForId(spaceId, spaceMap);
    const pool = poolByKey[key];
    const dayKey = `${spaceId}:${today}`;
    let usedTimes = timesUsedByDay.get(dayKey);
    if (!usedTimes) {
      usedTimes = new Set();
      timesUsedByDay.set(dayKey, usedTimes);
    }
    const todayCount = 5 + (spaceId.charCodeAt(0) % 4);
    for (let i = 0; i < todayCount; i++) {
      const title = pickUniqueTitle(pool, dayKey, `today:${i}`);
      const done = i < 2;
      const status = done ? 'done' : i === 2 ? 'doing' : 'todo';
      let dueTime = todayTimes[(i + order) % todayTimes.length]!;
      while (usedTimes.has(dueTime) && usedTimes.size < todayTimes.length) {
        dueTime = todayTimes[(i + usedTimes.size) % todayTimes.length]!;
      }
      if (!usedTimes.has(dueTime)) usedTimes.add(dueTime);
      tasks.push({
        id: newId(),
        spaceId,
        title,
        notes: 'Sample task due today.',
        status,
        priority: i % 4,
        dueDate: today,
        dueTime,
        doneAt: done ? nowIso() : null,
        projectId: i % 3 === 0 ? projects[i % projects.length]!.id : null,
        order: order++,
        tags: i % 5 === 0 ? [tags[1]!.name] : [],
        deletedAt: null,
        ...stampPair(),
      });
    }
  }

  const habits: Habit[] = [
    { id: newId(), spaceId: lifeId, name: 'Journal', icon: 'Pencil', schedule: { type: 'daily' }, target: 1, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: bodyId, name: 'Workout', icon: 'Dumbbell', schedule: { type: 'weekly', days: [1, 3, 5] }, target: 1, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: bodyId, name: 'Steps', icon: 'Circle', schedule: { type: 'daily' }, target: 8000, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: lifeId, name: 'Read', icon: 'BookOpen', schedule: { type: 'xPerWeek', n: 4 }, target: 30, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: jobsId, name: 'Applications', icon: 'Briefcase', schedule: { type: 'weekly', days: [1, 2, 4] }, target: 2, archivedAt: null, ...stampPair() },
    { id: newId(), spaceId: lifeId, name: 'Meditate', icon: 'Moon', schedule: { type: 'daily' }, target: 1, archivedAt: null, ...stampPair() },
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
    icon: 'Zap',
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
          energy: null,
          tags: i % 3 === 0 ? ['stress'] : [],
          clientId: '',
          rev: 0,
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