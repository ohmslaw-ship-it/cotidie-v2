import { db, TABLE_NAMES } from './db';

export type TableCounts = Record<(typeof TABLE_NAMES)[number], number>;

export async function getTableCounts(): Promise<TableCounts> {
  const counts = {} as TableCounts;
  await Promise.all(
    TABLE_NAMES.map(async (name) => {
      counts[name] = await db.table(name).count();
    }),
  );
  return counts;
}