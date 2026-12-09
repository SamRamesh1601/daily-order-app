import type { SQLiteDatabase } from "expo-sqlite";
import { MIGRATIONS } from ".";

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync("PRAGMA journal_mode = WAL;");
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  const current = row?.user_version ?? 0;
  if (current >= MIGRATIONS.length) {
    await db.execAsync("PRAGMA foreign_keys = ON;");
    return;
  }
  // Foreign keys must be off while a parent table is dropped, otherwise
  // ON DELETE CASCADE would erase every report_items row. The pragma is
  // ignored inside a transaction, so it is set before one starts.
  await db.execAsync("PRAGMA foreign_keys = OFF;");
  for (let version = current; version < MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
  const broken = await db.getAllAsync("PRAGMA foreign_key_check");
  if (broken.length > 0) throw new Error("Migration left broken references");
  await db.execAsync("PRAGMA foreign_keys = ON;");
}
