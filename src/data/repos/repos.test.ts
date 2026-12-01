import { beforeEach, describe, expect, it } from 'vitest';

import { db } from '../db';
import { clearAllData } from '../backup';
import { todayYmd } from '../ids';
import { entriesRepo } from './entries';
import { habitLogsRepo } from './habitLogs';
import { spacesRepo } from './spaces';
import { tasksRepo } from './tasks';

beforeEach(async () => {
  await clearAllData();
});

describe('repos', () => {
  it('CRUD space and soft-delete task', async () => {
    const space = await spacesRepo.create({
      name: 'Test',
      icon: 'T',
      color: '#000',
      order: 0,
    });
    const task = await tasksRepo.create({
      spaceId: space.id,
      title: 'Do thing',
      notes: '',
      status: 'todo',
      priority: 1,
      dueDate: todayYmd(),
      dueTime: null,
      projectId: null,
      order: 0,
      tags: [],
    });
    await tasksRepo.softDelete(task.id);
    const listed = await tasksRepo.list({ spaceId: space.id });
    expect(listed).toHaveLength(0);
    const restored = await tasksRepo.restore(task.id);
    expect(restored.deletedAt).toBeNull();
  });

  it('enforces unique habit log per day', async () => {
    const space = await spacesRepo.create({
      name: 'H',
      icon: 'H',
      color: '#111',
      order: 0,
    });
    const { habitsRepo } = await import('./habits');
    const habit = await habitsRepo.create({
      spaceId: space.id,
      name: 'Run',
      icon: 'R',
      schedule: { type: 'daily' },
      target: 1,
    });
    const date = todayYmd();
    await habitLogsRepo.create({ habitId: habit.id, date, value: 1 });
    await expect(habitLogsRepo.create({ habitId: habit.id, date, value: 2 })).rejects.toThrow();
  });

  it('rejects duplicate daily entry', async () => {
    const space = await spacesRepo.create({
      name: 'J',
      icon: 'J',
      color: '#222',
      order: 0,
    });
    const date = todayYmd();
    await entriesRepo.create({
      spaceId: space.id,
      date,
      kind: 'daily',
      title: 'One',
      content: null,
      mood: 3,
      energy: null,
      tags: [],
    });
    await expect(
      entriesRepo.create({
        spaceId: space.id,
        date,
        kind: 'daily',
        title: 'Two',
        content: null,
        mood: 2,
        energy: null,
        tags: [],
      }),
    ).rejects.toThrow();
  });
});

describe('indexed list perf', () => {
  it('lists by compound index under 100ms with seeded rows', async () => {
    const space = await spacesRepo.create({
      name: 'Perf',
      icon: 'P',
      color: '#333',
      order: 0,
    });
    const rows = Array.from({ length: 2000 }, (_, i) => ({
      id: `t${i}`,
      spaceId: space.id,
      title: `Task ${i}`,
      notes: '',
      status: 'todo' as const,
      priority: 0,
      dueDate: todayYmd(),
      dueTime: null,
      doneAt: null,
      projectId: null,
      order: i,
      tags: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deletedAt: null,
    }));
    await db.tasks.bulkAdd(rows);
    const t0 = performance.now();
    await db.tasks.where('[spaceId+status]').equals([space.id, 'todo']).toArray();
    const ms = performance.now() - t0;
    expect(ms).toBeLessThan(100);
  });
});