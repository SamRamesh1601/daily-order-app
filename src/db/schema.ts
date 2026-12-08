// Money is stored as whole paise/cents (integers) to avoid rounding errors.
export const SCHEMA_VERSION = 2;

export const SCHEMA_V1 = `
CREATE TABLE organization (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  contact TEXT NOT NULL,
  head_office TEXT NOT NULL,
  currency TEXT NOT NULL,
  footer TEXT NOT NULL DEFAULT '',
  logo_file TEXT
);
CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price_minor INTEGER NOT NULL CHECK (price_minor > 0),
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_date TEXT NOT NULL UNIQUE,
  report_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'generated', 'submitted')),
  submitted_at TEXT
);
CREATE TABLE report_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_minor INTEGER NOT NULL CHECK (price_minor > 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);
`;

// v2: Head Office removed, address optional.
export const SCHEMA_V2 = `
CREATE TABLE organization_v2 (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL,
  currency TEXT NOT NULL,
  footer TEXT NOT NULL DEFAULT '',
  logo_file TEXT
);
INSERT INTO organization_v2 (id, name, address, contact, currency, footer, logo_file)
  SELECT id, name, address, contact, currency, footer, logo_file FROM organization;
DROP TABLE organization;
ALTER TABLE organization_v2 RENAME TO organization;
`;
