import type { SQLiteDatabase } from 'expo-sqlite';
import type { CurrencyCode } from '../utils/currency';

export type Organization = {
  name: string;
  address: string;
  contact: string;
  headOffice: string;
  currency: CurrencyCode;
  footer: string;
  logoFile: string | null;
};

export function getOrganization(db: SQLiteDatabase) {
  return db.getFirstAsync<Organization>(
    `SELECT name, address, contact, head_office AS headOffice, currency, footer, logo_file AS logoFile
     FROM organization WHERE id = 1`,
  );
}

export async function saveOrganization(db: SQLiteDatabase, o: Organization) {
  await db.runAsync(
    `INSERT INTO organization (id, name, address, contact, head_office, currency, footer, logo_file)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, address = excluded.address,
       contact = excluded.contact, head_office = excluded.head_office, currency = excluded.currency,
       footer = excluded.footer, logo_file = excluded.logo_file`,
    [o.name, o.address, o.contact, o.headOffice, o.currency, o.footer, o.logoFile],
  );
}
