type Param = string | number | null;

/** The part of expo-sqlite's SQLiteDatabase we use, so tests can run on Node's SQLite. */
export type Db = {
  execAsync(sql: string): Promise<unknown>;
  runAsync(sql: string, ...params: Param[]): Promise<unknown>;
  getAllAsync<T>(sql: string, ...params: Param[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...params: Param[]): Promise<T | null>;
};
