import type { SQLiteDatabase } from 'expo-sqlite';

export type Product = { id: number; name: string; priceMinor: number };

export const listActiveProducts = (db: SQLiteDatabase) =>
  db.getAllAsync<Product>(
    'SELECT id, name, price_minor AS priceMinor FROM products WHERE active = 1 ORDER BY name COLLATE NOCASE',
  );

export async function saveProductIfNew(db: SQLiteDatabase, name: string, priceMinor: number) {
  await db.runAsync(
    `INSERT INTO products (name, price_minor)
     SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM products WHERE LOWER(name) = LOWER(?))`,
    [name, priceMinor, name],
  );
}
