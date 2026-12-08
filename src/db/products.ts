import type { SQLiteDatabase } from "expo-sqlite";

export type Product = { id: number; name: string; priceMinor: number };

export const listActiveProducts = (db: SQLiteDatabase) =>
  db.getAllAsync<Product>(
    "SELECT id, name, price_minor AS priceMinor FROM products WHERE active = 1 ORDER BY name COLLATE NOCASE",
  );

export async function saveProductIfNew(
  db: SQLiteDatabase,
  name: string,
  priceMinor: number,
) {
  await db.runAsync(
    `INSERT INTO products (name, price_minor)
     SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM products WHERE LOWER(name) = LOWER(?))`,
    [name, priceMinor, name],
  );
}

export type ManagedProduct = Product & { active: boolean };

export async function listAllProducts(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<Product & { active: number }>(
    "SELECT id, name, price_minor AS priceMinor, active FROM products ORDER BY name COLLATE NOCASE",
  );
  return rows.map((row): ManagedProduct => ({
    ...row,
    active: row.active === 1,
  }));
}

/** True when another product (not `exceptId`) already has this name. */
export async function productNameExists(
  db: SQLiteDatabase,
  name: string,
  exceptId = 0,
) {
  const row = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM products WHERE LOWER(name) = LOWER(?) AND id != ? LIMIT 1",
    [name, exceptId],
  );
  return row !== null;
}

export const addProduct = (
  db: SQLiteDatabase,
  name: string,
  priceMinor: number,
) =>
  db.runAsync("INSERT INTO products (name, price_minor) VALUES (?, ?)", [
    name,
    priceMinor,
  ]);

export const updateProduct = (
  db: SQLiteDatabase,
  id: number,
  name: string,
  priceMinor: number,
) =>
  db.runAsync("UPDATE products SET name = ?, price_minor = ? WHERE id = ?", [
    name,
    priceMinor,
    id,
  ]);

export const setProductActive = (
  db: SQLiteDatabase,
  id: number,
  active: boolean,
) =>
  db.runAsync("UPDATE products SET active = ? WHERE id = ?", [
    active ? 1 : 0,
    id,
  ]);

// Report lines keep their own copy of the name and price, so old reports are not affected.
export const deleteProduct = (db: SQLiteDatabase, id: number) =>
  db.runAsync("DELETE FROM products WHERE id = ?", [id]);
