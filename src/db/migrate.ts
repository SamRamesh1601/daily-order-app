import type { SQLiteDatabase } from "expo-sqlite";
import { SCHEMA_V1, SCHEMA_V2, SCHEMA_VERSION } from "./schema";

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;
  await db.withTransactionAsync(async () => {
    if (version < 1) await db.execAsync(SCHEMA_V1);
    if (version < 2) await db.execAsync(SCHEMA_V2);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
