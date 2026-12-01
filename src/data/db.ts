import Dexie, { type EntityTable } from 'dexie';

import type {
  BoardItem,
  Entry,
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
export const DB_VERSION = 1;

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

  constructor() {
    super(DB_NAME);
    this.version(DB_VERSION).stores({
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
] as const;