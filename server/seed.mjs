import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, withTx } from './db.mjs';
import { hashPassword } from './auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.resolve(__dirname, '..', 'supabase', 'migrations');

export const SEED_IDS = {
  users: {
    admin: '11111111-1111-4111-8111-000000000001',
    salesA: '11111111-1111-4111-8111-000000000002',
    salesB: '11111111-1111-4111-8111-000000000003',
    prod: '11111111-1111-4111-8111-000000000004',
    auditor: '11111111-1111-4111-8111-000000000005',
    owner: '11111111-1111-4111-8111-000000000006',
  },
  customers: {
    retailerA: '22222222-2222-4222-8222-000000000001',
    distributorB: '22222222-2222-4222-8222-000000000002',
  },
  suppliers: {
    meenakshi: '33333333-3333-4333-8333-000000000001',
  },
  rawMaterials: {
    flour: '44444444-4444-4444-8444-000000000001',
    oil: '44444444-4444-4444-8444-000000000002',
    spice: '44444444-4444-4444-8444-000000000003',
  },
  packaging: {
    pouch: '55555555-5555-4555-8555-000000000001',
    carton: '55555555-5555-4555-8555-000000000002',
  },
  products: {
    murukku200g: '66666666-6666-4666-8666-000000000001',
  },
  bomHeader: '77777777-7777-4777-8777-000000000001',
  bomItems: {
    flour: '88888888-8888-4888-8888-000000000001',
    oil: '88888888-8888-4888-8888-000000000002',
    spice: '88888888-8888-4888-8888-000000000003',
    pouch: '88888888-8888-4888-8888-000000000004',
    carton: '88888888-8888-4888-8888-000000000005',
  },
};

const SEED_USERS = [
  { id: SEED_IDS.users.admin, email: 'admin@factoryflow.in', fullName: 'Suresh Kumar (Admin)', role: 'ADMIN', phone: '+91 94431 11001' },
  { id: SEED_IDS.users.salesA, email: 'salesman.a@factoryflow.in', fullName: 'Muthu Vel (Salesman TN)', role: 'SALESMAN', phone: '+91 94431 11002' },
  { id: SEED_IDS.users.salesB, email: 'salesman.b@factoryflow.in', fullName: 'Karthik Raja (Salesman KA)', role: 'SALESMAN', phone: '+91 94431 11003' },
  { id: SEED_IDS.users.prod, email: 'production@factoryflow.in', fullName: 'Shanmugam (Production Supervisor)', role: 'PRODUCTION', phone: '+91 94431 11004' },
  { id: SEED_IDS.users.auditor, email: 'auditor@factoryflow.in', fullName: 'Rajaraman CA (Internal Auditor)', role: 'AUDITOR', phone: '+91 94431 11005' },
  { id: SEED_IDS.users.owner, email: 'owner@factoryflow.in', fullName: 'Annamalai Chettiar (Managing Partner)', role: 'OWNER', phone: '+91 94431 11000' },
];

export async function runMigrationsIfNeeded() {
  const { rows } = await pool.query(`
    SELECT to_regclass('public.profiles') AS has_profiles,
           to_regclass('public.benchmark_logs') AS has_benchmark_logs
  `);

  if (!rows[0].has_profiles) {
    const sql001 = await fs.readFile(path.join(MIGRATIONS_DIR, '001_factoryflow_schema.sql'), 'utf8');
    await pool.query(sql001);
    const sql002 = await fs.readFile(path.join(MIGRATIONS_DIR, '002_stored_procedures.sql'), 'utf8');
    await pool.query(sql002);
  }

  if (!rows[0].has_benchmark_logs) {
    const sql003 = await fs.readFile(path.join(MIGRATIONS_DIR, '003_hardening_and_seed.sql'), 'utf8');
    await pool.query(sql003);
  }
}

export async function seedUsersAndMaster(client) {
  const defaultPassHash = hashPassword('factory123');
  for (const u of SEED_USERS) {
    await client.query(
      `INSERT INTO profiles (id, email, full_name, role, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE
       SET password_hash = COALESCE(profiles.password_hash, EXCLUDED.password_hash)`,
      [u.id, u.email, u.fullName, u.role, u.phone, defaultPassHash]
    );
  }

  await client.query(
    `INSERT INTO customers (id, code, name, contact_person, phone, email, address, state, gstin, credit_limit, outstanding_balance, assigned_salesman_id)
     VALUES
       ($1, 'CUST-001', 'Sri Krishna Sweets & Retailer A', 'Srinivasan', '+91 98421 22334', 'retailer.a@krishnasweets.com', '42 NSB Road, Main Bazaar, Tiruchirappalli, Tamil Nadu', 'Tamil Nadu', '33AAAAA1234A1Z5', 100000.00, 0.00, $3),
       ($2, 'CUST-002', 'Cauvery Food Distributors B', 'Venkatesh Rao', '+91 98860 77889', 'orders@cauverydistributors.in', '15/2 BVK Iyengar Road, Bengaluru, Karnataka', 'Karnataka', '29BBBBB5678B1Z2', 150000.00, 0.00, $4)
     ON CONFLICT (id) DO NOTHING`,
    [SEED_IDS.customers.retailerA, SEED_IDS.customers.distributorB, SEED_IDS.users.salesA, SEED_IDS.users.salesB]
  );

  await client.query(
    `INSERT INTO suppliers (id, code, name, contact_person, phone, email, address, state, gstin)
     VALUES ($1, 'SUPP-001', 'Sri Meenakshi Agro Traders', 'Sundaravadivel', '+91 94422 33445', 'sales@meenakshiagro.com', 'East Masi Street, Madurai, Tamil Nadu', 'Tamil Nadu', '33CCCCM9988C1Z8')
     ON CONFLICT (id) DO NOTHING`,
    [SEED_IDS.suppliers.meenakshi]
  );

  await client.query(
    `INSERT INTO raw_materials (id, code, name, category, unit, reorder_level, current_stock, weighted_avg_cost)
     VALUES
       ($1, 'RM-FLOUR', 'Raw Flour Mix (Rice + Urad)', 'FLOUR', 'kg', 25.0000, 100.0000, 42.0000),
       ($2, 'RM-OIL', 'Refined Cooking Oil', 'OIL', 'litres', 10.0000, 30.0000, 140.0000),
       ($3, 'RM-SPICE', 'South Indian Murukku Spice Mix & Salt', 'SPICE_MIX', 'kg', 2.0000, 5.0000, 200.0000)
     ON CONFLICT (id) DO NOTHING`,
    [SEED_IDS.rawMaterials.flour, SEED_IDS.rawMaterials.oil, SEED_IDS.rawMaterials.spice]
  );

  await client.query(
    `INSERT INTO packaging_materials (id, code, name, type, unit, capacity_packets, reorder_level, current_stock, standard_cost)
     VALUES
       ($1, 'PKG-POUCH-200G', 'Printed Murukku Pouch 200g (Nitrogen Flushed)', 'POUCH', 'pieces', 1, 100.0000, 500.0000, 2.5000),
       ($2, 'PKG-CARTON', 'Corrugated Master Shipper Carton (Holds 20 Packets)', 'CARTON', 'pieces', 20, 10.0000, 30.0000, 15.0000)
     ON CONFLICT (id) DO NOTHING`,
    [SEED_IDS.packaging.pouch, SEED_IDS.packaging.carton]
  );

  await client.query(
    `INSERT INTO products (id, code, name, hsn_code, pack_size, unit, selling_price, gst_rate, current_stock, reorder_level, shelf_life_days)
     VALUES ($1, 'FG-MURUKKU-200G', 'Traditional Murukku 200 g', '1905', '200 g', 'packets', 50.00, 5.00, 50.0000, 50.0000, 90)
     ON CONFLICT (id) DO NOTHING`,
    [SEED_IDS.products.murukku200g]
  );

  await client.query(
    `INSERT INTO bom_headers (id, product_id, version, batch_size_packets, expected_output_packets, tolerance_pct, is_active)
     VALUES ($1, $2, 'v1.0 (Standard Benchmark)', 200, 200, 3.00, TRUE)
     ON CONFLICT (id) DO NOTHING`,
    [SEED_IDS.bomHeader, SEED_IDS.products.murukku200g]
  );

  await client.query(
    `INSERT INTO bom_items (id, bom_header_id, item_type, raw_material_id, packaging_material_id, standard_qty, unit)
     VALUES
       ($1, $6, 'RAW_MATERIAL', $7, NULL, 40.0000, 'kg'),
       ($2, $6, 'RAW_MATERIAL', $8, NULL, 10.0000, 'litres'),
       ($3, $6, 'RAW_MATERIAL', $9, NULL, 1.2000, 'kg'),
       ($4, $6, 'PACKAGING', NULL, $10, 200.0000, 'pieces'),
       ($5, $6, 'PACKAGING', NULL, $11, 10.0000, 'pieces')
     ON CONFLICT (id) DO NOTHING`,
    [
      SEED_IDS.bomItems.flour,
      SEED_IDS.bomItems.oil,
      SEED_IDS.bomItems.spice,
      SEED_IDS.bomItems.pouch,
      SEED_IDS.bomItems.carton,
      SEED_IDS.bomHeader,
      SEED_IDS.rawMaterials.flour,
      SEED_IDS.rawMaterials.oil,
      SEED_IDS.rawMaterials.spice,
      SEED_IDS.packaging.pouch,
      SEED_IDS.packaging.carton,
    ]
  );
}

export async function insertOpeningStockLedger(client) {
  await client.query(
    `INSERT INTO stock_ledger (
       transaction_id, transaction_type, item_type, item_id, item_name,
       quantity_in, quantity_out, unit, unit_rate, total_value,
       resulting_balance, reference_document, created_by, created_at
     ) VALUES
       ('TX-OP-FLOUR', 'OPENING_STOCK', 'RAW_MATERIAL', $1, 'Raw Flour Mix (Rice + Urad)', 100, 0, 'kg', 42.0000, 4200.00, 100, 'Opening Audit Inventory FY26', $7, '2026-11-01T08:00:00Z'),
       ('TX-OP-OIL', 'OPENING_STOCK', 'RAW_MATERIAL', $2, 'Refined Cooking Oil', 30, 0, 'litres', 140.0000, 4200.00, 30, 'Opening Audit Inventory FY26', $7, '2026-11-01T08:00:01Z'),
       ('TX-OP-SPICE', 'OPENING_STOCK', 'RAW_MATERIAL', $3, 'South Indian Murukku Spice Mix & Salt', 5, 0, 'kg', 200.0000, 1000.00, 5, 'Opening Audit Inventory FY26', $7, '2026-11-01T08:00:02Z'),
       ('TX-OP-POUCH', 'OPENING_STOCK', 'PACKAGING', $4, 'Printed Murukku Pouch 200g', 500, 0, 'pieces', 2.5000, 1250.00, 500, 'Opening Audit Inventory FY26', $7, '2026-11-01T08:00:03Z'),
       ('TX-OP-CARTON', 'OPENING_STOCK', 'PACKAGING', $5, 'Corrugated Master Shipper Carton', 30, 0, 'pieces', 15.0000, 450.00, 30, 'Opening Audit Inventory FY26', $7, '2026-11-01T08:00:04Z'),
       ('TX-OP-FG', 'OPENING_STOCK', 'FINISHED_GOODS', $6, 'Traditional Murukku 200 g', 50, 0, 'packets', 31.0000, 1550.00, 50, 'Opening Finished Stock FY26', $7, '2026-11-01T08:00:05Z')`,
    [
      SEED_IDS.rawMaterials.flour,
      SEED_IDS.rawMaterials.oil,
      SEED_IDS.rawMaterials.spice,
      SEED_IDS.packaging.pouch,
      SEED_IDS.packaging.carton,
      SEED_IDS.products.murukku200g,
      SEED_IDS.users.admin,
    ]
  );
}

export async function resetDatabaseToOpening(client, performedById = SEED_IDS.users.admin, logDesc = 'Reset database to initial Opening Stock benchmark state') {
  await client.query(`
    TRUNCATE TABLE
      payment_allocations,
      payments,
      credit_notes,
      dispatches,
      invoice_items,
      invoices,
      sales_order_items,
      sales_orders,
      production_material_issues,
      production_runs,
      purchase_items,
      purchases,
      stock_ledger,
      benchmark_logs,
      audit_logs
    RESTART IDENTITY CASCADE
  `);

  await client.query(`UPDATE customers SET outstanding_balance = 0.00, updated_at = NOW()`);
  await client.query(`UPDATE raw_materials SET current_stock = 100.0000, weighted_avg_cost = 42.0000, updated_at = NOW() WHERE id = $1`, [SEED_IDS.rawMaterials.flour]);
  await client.query(`UPDATE raw_materials SET current_stock = 30.0000, weighted_avg_cost = 140.0000, updated_at = NOW() WHERE id = $1`, [SEED_IDS.rawMaterials.oil]);
  await client.query(`UPDATE raw_materials SET current_stock = 5.0000, weighted_avg_cost = 200.0000, updated_at = NOW() WHERE id = $1`, [SEED_IDS.rawMaterials.spice]);
  await client.query(`UPDATE packaging_materials SET current_stock = 500.0000, standard_cost = 2.5000, updated_at = NOW() WHERE id = $1`, [SEED_IDS.packaging.pouch]);
  await client.query(`UPDATE packaging_materials SET current_stock = 30.0000, standard_cost = 15.0000, updated_at = NOW() WHERE id = $1`, [SEED_IDS.packaging.carton]);
  await client.query(`UPDATE products SET current_stock = 50.0000, updated_at = NOW() WHERE id = $1`, [SEED_IDS.products.murukku200g]);

  await insertOpeningStockLedger(client);

  await client.query(
    `INSERT INTO audit_logs (entity_name, entity_id, action, new_values, performed_by)
     VALUES ('SYSTEM', $1, 'POST_LEDGER', $2::jsonb, $3)`,
    [SEED_IDS.products.murukku200g, JSON.stringify({ description: logDesc }), performedById]
  );
}

export async function ensureDatabaseReadyAndSeeded() {
  if (!pool) {
    console.log('[FactoryFlow Backend] In-Memory state ready.');
    return;
  }
  await runMigrationsIfNeeded();
  await withTx(async (client) => {
    await seedUsersAndMaster(client);
    const { rows } = await client.query('SELECT COUNT(*)::int AS cnt FROM stock_ledger');
    if (rows[0].cnt === 0) {
      await insertOpeningStockLedger(client);
      await client.query(
        `INSERT INTO audit_logs (entity_name, entity_id, action, new_values, performed_by)
         VALUES ('SYSTEM', $1, 'POST_LEDGER', $2::jsonb, $3)`,
        [SEED_IDS.products.murukku200g, JSON.stringify({ description: 'Initialized opening benchmark inventory for FactoryFlow' }), SEED_IDS.users.admin]
      );
    }
  });
}
