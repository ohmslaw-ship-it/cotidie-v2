import { z } from 'zod';

import { db } from '../db';
import type { HabitLog } from '../types';
import { habitLogSchema } from '../types';
import { makeId, onFirstWrite, stamps } from './helpers';

const createSchema = habitLogSchema.omit({ id: true, createdAt: true });

export const habitLogsRepo = {
  async create(input: z.input<typeof createSchema>): Promise<HabitLog> {
    const data = createSchema.parse(input);
    await onFirstWrite();
    const existing = await db.habitLogs
      .where('[habitId+date]')
      .equals([data.habitId, data.date])
      .first();
    if (existing) {
      throw new Error(`Habit log already exists for ${data.date}`);
    }
    const row: HabitLog = { id: makeId(), ...stamps(), ...data };
    await db.habitLogs.add(row);
    return row;
  },

  async upsert(input: z.input<typeof createSchema>): Promise<HabitLog> {
    const data = createSchema.parse(input);
    const existing = await db.habitLogs
      .where('[habitId+date]')
      .equals([data.habitId, data.date])
      .first();
    if (existing) {
      const row: HabitLog = { ...existing, value: data.value };
      await db.habitLogs.put(row);
      return row;
    }
    return this.create(data);
  },

  async get(id: string): Promise<HabitLog | undefined> {
    return db.habitLogs.get(id);
  },

  async list(opts: { habitId: string; from?: string; to?: string }): Promise<HabitLog[]> {
    let rows = await db.habitLogs.where('habitId').equals(opts.habitId).toArray();
    if (opts.from) rows = rows.filter((r) => r.date >= opts.from!);
    if (opts.to) rows = rows.filter((r) => r.date <= opts.to!);
    rows.sort((a, b) => a.date.localeCompare(b.date));
    return rows;
  },

  async hardDelete(id: string): Promise<void> {
    await db.habitLogs.delete(id);
  },
};