import type { Db } from './types';

// One connection is shared, so transactions have to run one after another.
let queue: Promise<unknown> = Promise.resolve();

export function transaction<T>(db: Db, work: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    await db.execAsync('BEGIN');
    try {
      const result = await work();
      await db.execAsync('COMMIT');
      return result;
    } catch (error) {
      await db.execAsync('ROLLBACK');
      throw error;
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function lastInsertId(db: Db): Promise<number> {
  return (await db.getFirstAsync<{ id: number }>('SELECT last_insert_rowid() AS id'))!.id;
}
