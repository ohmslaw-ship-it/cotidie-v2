import { z } from 'zod';

export const tipTapJsonSchema = z.record(z.string(), z.unknown()).nullable().default(null);

export const habitScheduleSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('daily') }),
  z.object({
    type: z.literal('weekly'),
    days: z.array(z.number().int().min(0).max(6)),
  }),
  z.object({ type: z.literal('xPerWeek'), n: z.number().int().positive() }),
]);

export type HabitSchedule = z.infer<typeof habitScheduleSchema>;

export const linkEntityTypeSchema = z.enum(['entry', 'note', 'task', 'project']);
export type LinkEntityType = z.infer<typeof linkEntityTypeSchema>;

export const taskStatusSchema = z.enum(['todo', 'doing', 'done']);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const boardItemKindSchema = z.enum(['card', 'sticky', 'image', 'frame']);
export type BoardItemKind = z.infer<typeof boardItemKindSchema>;

export const entryKindSchema = z.enum(['daily', 'free']);
export type EntryKind = z.infer<typeof entryKindSchema>;

export const spaceSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  icon: z.string(),
  color: z.string(),
  order: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archivedAt: z.string().nullable(),
});

export type Space = z.infer<typeof spaceSchema>;

export const spaceCreateSchema = spaceSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  archivedAt: true,
});

export const entrySchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kind: entryKindSchema,
  title: z.string(),
  content: tipTapJsonSchema,
  plainText: z.string(),
  mood: z.number().int().min(1).max(5).nullable(),
  energy: z.number().int().min(1).max(5).nullable(),
  tags: z.array(z.string()),
  clientId: z.string().optional().default(''),
  rev: z.number().int().nonnegative().optional().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});

export type Entry = z.infer<typeof entrySchema>;

export const noteSchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  title: z.string(),
  content: tipTapJsonSchema,
  plainText: z.string(),
  tags: z.array(z.string()),
  pinned: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});

export type Note = z.infer<typeof noteSchema>;

export const taskSchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  title: z.string(),
  notes: z.string(),
  status: taskStatusSchema,
  priority: z.number().int().min(0).max(3),
  dueDate: z.string().nullable(),
  dueTime: z.string().nullable(),
  doneAt: z.string().nullable(),
  projectId: z.string().nullable(),
  order: z.number(),
  tags: z.array(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});

export type Task = z.infer<typeof taskSchema>;

export const projectSchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  name: z.string().min(1),
  color: z.string(),
  status: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
});

export type Project = z.infer<typeof projectSchema>;

export const habitSchema = z.object({
  id: z.string(),
  spaceId: z.string(),
  name: z.string().min(1),
  icon: z.string(),
  schedule: habitScheduleSchema,
  target: z.number(),
  archivedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Habit = z.infer<typeof habitSchema>;

export const habitLogSchema = z.object({
  id: z.string(),
  habitId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  value: z.number(),
  createdAt: z.string(),
});

export type HabitLog = z.infer<typeof habitLogSchema>;

export const linkSchema = z.object({
  id: z.string(),
  fromType: linkEntityTypeSchema,
  fromId: z.string(),
  toType: linkEntityTypeSchema,
  toId: z.string(),
  createdAt: z.string(),
});

export type Link = z.infer<typeof linkSchema>;

export const tagSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  color: z.string(),
  createdAt: z.string(),
});

export type Tag = z.infer<typeof tagSchema>;

export const boardItemSchema = z.object({
  id: z.string(),
  boardId: z.string(),
  refType: linkEntityTypeSchema.nullable(),
  refId: z.string().nullable(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  z: z.number(),
  kind: boardItemKindSchema,
  data: z.record(z.string(), z.unknown()).nullable(),
  updatedAt: z.string(),
});

export type BoardItem = z.infer<typeof boardItemSchema>;

export const settingSchema = z.object({
  key: z.string(),
  value: z.unknown(),
});

export type Setting = z.infer<typeof settingSchema>;

export type SearchableType = 'entry' | 'note' | 'task' | 'project';

export const assetSchema = z.object({
  id: z.string(),
  mime: z.string(),
  w: z.number().int().positive().nullable(),
  h: z.number().int().positive().nullable(),
  createdAt: z.string(),
});

export type AssetMeta = z.infer<typeof assetSchema>;

export type AssetRecord = AssetMeta & { blob: Blob };

export const entrySnapshotSchema = z.object({
  id: z.string(),
  entryId: z.string(),
  title: z.string(),
  content: tipTapJsonSchema,
  createdAt: z.string(),
});

export type EntrySnapshot = z.infer<typeof entrySnapshotSchema>;

export const BACKUP_SCHEMA_VERSION = 2;

/** Serialized asset row for backup JSON (blob as base64). */
export type AssetBackupRow = AssetMeta & { dataBase64: string };