import Dexie, { type EntityTable } from 'dexie';

import { migrateIconValue } from '@/lib/icons';

import type {
  AssetRecord,
  BoardItem,
  Entry,
  EntrySnapshot,
  Habit,
  HabitLog,
  Link,
  Note,
  Project,
  Setting,
  Space,
  Tag,
  Task,
} from './types';

export const DB_NAME = 'cotidie';
export const DB_VERSION = 4;

export type CotidieTables = {
  spaces: EntityTable<Space, 'id'>;
  entries: EntityTable<Entry, 'id'>;
  notes: EntityTable<Note, 'id'>;
  tasks: EntityTable<Task, 'id'>;
  projects: EntityTable<Project, 'id'>;
  habits: EntityTable<Habit, 'id'>;
  habitLogs: EntityTable<HabitLog, 'id'>;
  links: EntityTable<Link, 'id'>;
  tags: EntityTable<Tag, 'id'>;
  boardItems: EntityTable<BoardItem, 'id'>;
  settings: EntityTable<Setting, 'key'>;
  assets: EntityTable<AssetRecord, 'id'>;
  entrySnapshots: EntityTable<EntrySnapshot, 'id'>;
};

export class CotidieDB extends Dexie {
  spaces!: EntityTable<Space, 'id'>;
  entries!: EntityTable<Entry, 'id'>;
  notes!: EntityTable<Note, 'id'>;
  tasks!: EntityTable<Task, 'id'>;
  projects!: EntityTable<Project, 'id'>;
  habits!: EntityTable<Habit, 'id'>;
  habitLogs!: EntityTable<HabitLog, 'id'>;
  links!: EntityTable<Link, 'id'>;
  tags!: EntityTable<Tag, 'id'>;
  boardItems!: EntityTable<BoardItem, 'id'>;
  settings!: EntityTable<Setting, 'key'>;
  assets!: EntityTable<AssetRecord, 'id'>;
  entrySnapshots!: EntityTable<EntrySnapshot, 'id'>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      spaces: 'id, name, order, createdAt, archivedAt',
      entries:
        'id, spaceId, date, kind, mood, [spaceId+date], [spaceId+updatedAt], *tags, deletedAt, updatedAt',
      notes: 'id, spaceId, pinned, [spaceId+updatedAt], *tags, deletedAt, updatedAt',
      tasks:
        'id, spaceId, status, priority, dueDate, projectId, order, [spaceId+status], [spaceId+updatedAt], *tags, deletedAt, updatedAt',
      projects: 'id, spaceId, status, [spaceId+updatedAt], deletedAt, updatedAt',
      habits: 'id, spaceId, archivedAt, updatedAt',
      habitLogs: 'id, habitId, date, &[habitId+date]',
      links: 'id, [fromType+fromId], [toType+toId], createdAt',
      tags: 'id, &name, createdAt',
      boardItems: 'id, boardId, refType, refId, updatedAt',
      settings: 'key',
    });
    this.version(DB_VERSION)
      .stores({
        spaces: 'id, name, order, createdAt, archivedAt',
        entries:
          'id, spaceId, date, kind, mood, [spaceId+date], [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        notes: 'id, spaceId, pinned, [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        tasks:
          'id, spaceId, status, priority, dueDate, projectId, order, [spaceId+status], [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        projects: 'id, spaceId, status, [spaceId+updatedAt], deletedAt, updatedAt',
        habits: 'id, spaceId, archivedAt, updatedAt',
        habitLogs: 'id, habitId, date, &[habitId+date]',
        links: 'id, [fromType+fromId], [toType+toId], createdAt',
        tags: 'id, &name, createdAt',
        boardItems: 'id, boardId, refType, refId, updatedAt',
        settings: 'key',
        assets: 'id, createdAt, mime',
        entrySnapshots: 'id, entryId, createdAt, [entryId+createdAt]',
      })
      .upgrade(async (tx) => {
        const entries = await tx.table('entries').toArray();
        for (const row of entries) {
          if (row.energy === undefined) {
            await tx.table('entries').update(row.id, { energy: null });
          }
        }
      });
    this.version(3)
      .stores({
        spaces: 'id, name, order, createdAt, archivedAt',
        entries:
          'id, spaceId, date, kind, mood, [spaceId+date], [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        notes: 'id, spaceId, pinned, [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        tasks:
          'id, spaceId, status, priority, dueDate, projectId, order, [spaceId+status], [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        projects: 'id, spaceId, status, [spaceId+updatedAt], deletedAt, updatedAt',
        habits: 'id, spaceId, archivedAt, updatedAt',
        habitLogs: 'id, habitId, date, &[habitId+date]',
        links: 'id, [fromType+fromId], [toType+toId], createdAt',
        tags: 'id, &name, createdAt',
        boardItems: 'id, boardId, refType, refId, updatedAt',
        settings: 'key',
        assets: 'id, createdAt, mime',
        entrySnapshots: 'id, entryId, createdAt, [entryId+createdAt]',
      })
      .upgrade(async (tx) => {
        const entries = await tx.table('entries').toArray();
        for (const row of entries) {
          const patch: { rev?: number; clientId?: string } = {};
          if (row.rev === undefined) patch.rev = 0;
          if (row.clientId === undefined) patch.clientId = '';
          if (Object.keys(patch).length) await tx.table('entries').update(row.id, patch);
        }
      });
    this.version(4)
      .stores({
        spaces: 'id, name, order, createdAt, archivedAt',
        entries:
          'id, spaceId, date, kind, mood, [spaceId+date], [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        notes: 'id, spaceId, pinned, [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        tasks:
          'id, spaceId, status, priority, dueDate, projectId, order, [spaceId+status], [spaceId+updatedAt], *tags, deletedAt, updatedAt',
        projects: 'id, spaceId, status, [spaceId+updatedAt], deletedAt, updatedAt',
        habits: 'id, spaceId, archivedAt, updatedAt',
        habitLogs: 'id, habitId, date, &[habitId+date]',
        links: 'id, [fromType+fromId], [toType+toId], createdAt',
        tags: 'id, &name, createdAt',
        boardItems: 'id, boardId, refType, refId, updatedAt',
        settings: 'key',
        assets: 'id, createdAt, mime',
        entrySnapshots: 'id, entryId, createdAt, [entryId+createdAt]',
      })
      .upgrade(async (tx) => {
        const spaces = await tx.table('spaces').toArray();
        for (const row of spaces) {
          const icon = migrateIconValue(row.icon, row.name);
          if (icon !== row.icon) await tx.table('spaces').update(row.id, { icon });
        }
        const habits = await tx.table('habits').toArray();
        for (const row of habits) {
          const icon = migrateIconValue(row.icon, row.name);
          if (icon !== row.icon) await tx.table('habits').update(row.id, { icon });
        }
      });
  }
}

export const db = new CotidieDB();

export const TABLE_NAMES = [
  'spaces',
  'entries',
  'notes',
  'tasks',
  'projects',
  'habits',
  'habitLogs',
  'links',
  'tags',
  'boardItems',
  'settings',
  'assets',
  'entrySnapshots',
] as const;