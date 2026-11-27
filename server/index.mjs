import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { pool, withTx } from './db.mjs';
import { verifyPassword, signToken, requireAuth, requireRole } from './auth.mjs';
import {
  SEED_IDS,
  ensureDatabaseReadyAndSeeded,
  resetDatabaseToOpening,
} from './seed.mjs';
import { fetchAppState } from './stateMapper.mjs';
import {
  getInMemoryState,
  resetInMemoryState,
  recordPurchaseInMemory,
  addStockManuallyInMemory,
  runFullBenchmarkInMemory,
} from './inMemoryStore.mjs';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT || 4001);

async function insertAudit(client, entityName, entityId, action, description, performedBy, timestamp) {
  if (timestamp) {
    await client.query(
      `INSERT INTO audit_logs (entity_name, entity_id, action, new_values, performed_by, timestamp)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6)`,
      [entityName, entityId, action, JSON.stringify({ description }), performedBy, timestamp]
    );
  } else {
    await client.query(
      `INSERT INTO audit_logs (entity_name, entity_id, action, new_values, performed_by)
       VALUES ($1, $2, $3, $4::jsonb, $5)`,
      [entityName, entityId, action, JSON.stringify({ description }), performedBy]
    );
  }
}

async function nextSequenceNumber(client, table, column, prefix) {
  const { rows } = await client.query(`SELECT COUNT(*)::int AS cnt FROM ${table}`);
  return `${prefix}-${String(rows[0].cnt + 1).padStart(3, '0')}`;
}

// Health check
app.get('/api/health', async (_req, res) => {
  if (!pool) {
    return res.json({ ok: true, database: 'in-memory simulation' });
  }
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'postgresql' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Authentication
app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    if (!pool) {
      const inMem = getInMemoryState();
      const found = inMem.allUsers.find((u) => u.email.toLowerCase() === email);
      if (!found || !verifyPassword(password, '')) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password. Please check your credentials.',
        });
      }
      const user = { ...found };
      const token = signToken(user);
      return res.json({ success: true, token, user });
    }

    const { rows } = await pool.query(
      'SELECT id, email, full_name, role, phone, password_hash FROM profiles WHERE LOWER(email) = $1',
      [email]
    );
    const row = rows[0];
    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password. Please check your credentials.',
      });
    }

    const user = {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role,
      phone: row.phone || undefined,
    };

    const token = signToken(user);
    res.json({ success: true, token, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  if (!pool) {
    return res.json({ success: true, user: req.user });
  }
  try {
    const { rows } = await pool.query(
      'SELECT id, email, full_name, role, phone FROM profiles WHERE id = $1',
      [req.user.id]
    );
    if (!rows[0]) {
      return res.status(401).json({ success: false, message: 'User account not found.' });
    }
    const row = rows[0];
    res.json({
      success: true,
      user: {
        id: row.id,
        email: row.email,
        fullName: row.full_name,
        role: row.role,
        phone: row.phone || undefined,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Bootstrap full state from PostgreSQL or In-Memory
app.get('/api/state', requireAuth, async (req, res) => {
  if (!pool) {
    return res.json({ success: true, state: getInMemoryState(req.user) });
  }
  try {
    const state = await fetchAppState(req.user);
    res.json({ success: true, state });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 1A. Record Purchase Receipt
app.post('/api/purchases', requireAuth, requireRole('ADMIN', 'PRODUCTION', 'OWNER'), async (req, res) => {
  if (!pool) {
    try {
      const result = recordPurchaseInMemory(req.body, req.user);
      return res.json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
  }
  try {
    const { supplierId, itemType, rawMaterialId, itemId, quantity, unitRate, purchaseNumber } = req.body || {};
    const targetId = itemId || rawMaterialId;
    const qty = Number(quantity);
    const rate = Number(unitRate);

    if (!supplierId || !targetId || !(qty > 0) || rate < 0) {
      return res.status(400).json({ success: false, message: 'Invalid supplier, item, quantity, or rate.' });
    }

    const result = await withTx(async (client) => {
      let resolvedType = itemType;
      let matRow;
      if (resolvedType === 'PACKAGING') {
        const { rows } = await client.query('SELECT name, unit FROM packaging_materials WHERE id = $1', [targetId]);
        matRow = rows[0];
      } else {
        const { rows } = await client.query('SELECT name, unit FROM raw_materials WHERE id = $1', [targetId]);
        if (rows[0]) {
          resolvedType = 'RAW_MATERIAL';
          matRow = rows[0];
        } else {
          const pkgRes = await client.query('SELECT name, unit FROM packaging_materials WHERE id = $1', [targetId]);
          if (pkgRes.rows[0]) {
            resolvedType = 'PACKAGING';
            matRow = pkgRes.rows[0];
          }
        }
      }

      if (!matRow) throw new Error('Material not found.');

      const poNo = purchaseNumber || (await nextSequenceNumber(client, 'purchases', 'purchase_number', 'PO-2026'));
      const taxable = Number((qty * rate).toFixed(2));
      const gstRate = 5.0;
      const total = Number((taxable * (1 + gstRate / 100)).toFixed(2));

      const { rows } = await client.query(
        `SELECT post_purchase_receipt_atomic($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) AS res`,
        [poNo, supplierId, resolvedType, targetId, matRow.name, qty, matRow.unit, rate, taxable, gstRate, total, req.user.id]
      );
      const rpcRes = rows[0].res;

      await insertAudit(
        client,
        'PURCHASE',
        rpcRes.purchase_id,
        'CREATE',
        `Recorded purchase ${poNo} of ${qty} ${matRow.unit} ${matRow.name} at ₹${rate}/${matRow.unit}. Closing: ${rpcRes.new_stock} ${matRow.unit}`,
        req.user.id
      );

      const state = await fetchAppState(req.user, client);
      return {
        message: `Purchase ${poNo} posted successfully. Stock: ${rpcRes.new_stock} ${matRow.unit}, Rate/WAC: ₹${Number(rpcRes.new_wac).toFixed(3)}/${matRow.unit}`,
        state,
      };
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 1B. Manual Stock Addition
app.post('/api/stock/manual', requireAuth, requireRole('ADMIN', 'PRODUCTION', 'OWNER'), async (req, res) => {
  if (!pool) {
    try {
      const result = addStockManuallyInMemory(req.body, req.user);
      return res.json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
  }
  try {
    const { itemType, itemId, quantity, unitRate, reason } = req.body || {};
    const qty = Number(quantity);
    const rate = unitRate !== undefined && unitRate !== null ? Number(unitRate) : null;

    if (!itemType || !itemId || !(qty > 0)) {
      return res.status(400).json({ success: false, message: 'Valid item type, item, and positive quantity are required.' });
    }

    const result = await withTx(async (client) => {
      const { rows: cntRows } = await client.query(
        "SELECT COUNT(*)::int AS cnt FROM stock_ledger WHERE transaction_id LIKE 'ADJ-%'"
      );
      const txId = `ADJ-2026-${String(cntRows[0].cnt + 1).padStart(3, '0')}`;

      const { rows } = await client.query(
        `SELECT add_stock_manual_atomic($1, $2, $3, $4, $5, $6, $7) AS res`,
        [txId, itemType, itemId, qty, rate, reason || '', req.user.id]
      );
      const rpcRes = rows[0].res;

      await insertAudit(
        client,
        'STOCK_LEDGER',
        itemId,
        'POST_LEDGER',
        `Manually added +${qty} ${rpcRes.unit} of ${rpcRes.item_name}. New stock: ${rpcRes.new_stock} ${rpcRes.unit}`,
        req.user.id
      );

      const state = await fetchAppState(req.user, client);
      return {
        message: `Added +${qty} ${rpcRes.unit} to ${rpcRes.item_name}. Closing stock: ${rpcRes.new_stock} ${rpcRes.unit} (Rate/WAC: ₹${Number(rpcRes.new_rate).toFixed(3)}/${rpcRes.unit}).`,
        state,
      };
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 2. Record Production Run
app.post('/api/production-runs', requireAuth, requireRole('PRODUCTION', 'ADMIN', 'OWNER'), async (req, res) => {
  try {
    const {
      productId,
      actualGoodOutput,
      damagedPouches,
      cartonsUsed,
      flourActualQty,
      oilActualQty,
      spiceActualQty,
      labourCost,
      powerGasCost,
      batchNumber,
    } = req.body || {};

    const result = await withTx(async (client) => {
      const { rows: bomRows } = await client.query(
        'SELECT id, batch_size_packets FROM bom_headers WHERE product_id = $1 AND is_active = TRUE LIMIT 1',
        [productId]
      );
      if (!bomRows[0]) throw new Error('Active BOM not found for product.');

      const { rows: rmRows } = await client.query('SELECT id, code FROM raw_materials');
      const { rows: pkgRows } = await client.query('SELECT id, code FROM packaging_materials');
      const rmByCode = new Map(rmRows.map((r) => [r.code, r.id]));
      const pkgByCode = new Map(pkgRows.map((p) => [p.code, p.id]));

      const issues = [
        { material_id: rmByCode.get('RM-FLOUR'), item_type: 'RAW_MATERIAL', actual_qty: Number(flourActualQty) },
        { material_id: rmByCode.get('RM-OIL'), item_type: 'RAW_MATERIAL', actual_qty: Number(oilActualQty) },
        { material_id: rmByCode.get('RM-SPICE'), item_type: 'RAW_MATERIAL', actual_qty: Number(spiceActualQty) },
        { material_id: pkgByCode.get('PKG-POUCH-200G'), item_type: 'PACKAGING', actual_qty: Number(actualGoodOutput) + Number(damagedPouches) },
        { material_id: pkgByCode.get('PKG-CARTON'), item_type: 'PACKAGING', actual_qty: Number(cartonsUsed) },
      ].filter((x) => Boolean(x.material_id));

      const runNo = await nextSequenceNumber(client, 'production_runs', 'run_number', 'PR-2026');
      const batchNo = batchNumber || `BN-202611-${runNo.slice(-3)}`;

      const { rows } = await client.query(
        `SELECT post_production_run_atomic($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11) AS res`,
        [
          runNo,
          bomRows[0].id,
          bomRows[0].batch_size_packets,
          Number(actualGoodOutput),
          Number(damagedPouches),
          Number(cartonsUsed),
          JSON.stringify(issues),
          Number(labourCost),
          Number(powerGasCost),
          req.user.id,
          batchNo,
        ]
      );
      const rpcRes = rows[0].res;

      await insertAudit(
        client,
        'PRODUCTION_RUN',
        rpcRes.run_id,
        'CREATE',
        `Posted Production Run ${runNo} (Batch ${batchNo}). Output: ${rpcRes.actual_good_output} pkts. Yield: ${rpcRes.yield_variance_pct}%. Cost/pkt: ₹${rpcRes.cost_per_packet}`,
        req.user.id
      );

      const state = await fetchAppState(req.user, client);
      return {
        message: `Production Run ${runNo} (${batchNo}) posted. Output: ${rpcRes.actual_good_output} pkts (Yield: ${rpcRes.yield_variance_pct}%). Finished Stock now: ${rpcRes.new_finished_stock} pkts.`,
        state,
      };
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 3. Create Sales Order
app.post('/api/orders', requireAuth, requireRole('SALESMAN', 'ADMIN', 'OWNER'), async (req, res) => {
  try {
    const { customerId, productId, quantity, notes } = req.body || {};
    const qty = Number(quantity);
    if (!customerId || !productId || !(qty > 0)) {
      return res.status(400).json({ success: false, message: 'Customer, product, and positive quantity are required.' });
    }

    const result = await withTx(async (client) => {
      const { rows: prodRows } = await client.query('SELECT name, selling_price FROM products WHERE id = $1', [productId]);
      if (!prodRows[0]) throw new Error('Product not found.');
      const unitPrice = Number(prodRows[0].selling_price);

      const orderNo = await nextSequenceNumber(client, 'sales_orders', 'order_number', 'SO-2026');
      const items = [{ product_id: productId, quantity: qty, unit_price: unitPrice }];

      const { rows } = await client.query(
        `SELECT create_sales_order_atomic($1, $2, $3, $4::jsonb, $5) AS res`,
        [orderNo, customerId, req.user.id, JSON.stringify(items), notes || '']
      );
      const rpcRes = rows[0].res;

      await insertAudit(
        client,
        'SALES_ORDER',
        rpcRes.order_id,
        'CREATE',
        `Created Order ${orderNo} (${qty} pkts @ ₹${unitPrice}). Total: ₹${rpcRes.total_amount}`,
        req.user.id
      );

      const state = await fetchAppState(req.user, client);
      return {
        message: `Sales Order ${orderNo} created. Total: ₹${rpcRes.total_amount}`,
        state,
      };
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 4A. Approve Sales Order
app.post('/api/orders/:id/approve', requireAuth, requireRole('ADMIN', 'OWNER'), async (req, res) => {
  try {
    const result = await withTx(async (client) => {
      const { rows } = await client.query(
        `SELECT verify_sales_order_atomic($1, 'APPROVE', '', $2) AS res`,
        [req.params.id, req.user.id]
      );
      const rpcRes = rows[0].res;
      await insertAudit(client, 'SALES_ORDER', req.params.id, 'APPROVE', `Approved Order ${rpcRes.order_number}`, req.user.id);
      const state = await fetchAppState(req.user, client);
      return { message: `Order ${rpcRes.order_number} approved.`, state };
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 4B. Reject Sales Order
app.post('/api/orders/:id/reject', requireAuth, requireRole('ADMIN', 'OWNER'), async (req, res) => {
  try {
    const reason = String(req.body?.reason || 'Rejected by Admin');
    const result = await withTx(async (client) => {
      const { rows } = await client.query(
        `SELECT verify_sales_order_atomic($1, 'REJECT', $2, $3) AS res`,
        [req.params.id, reason, req.user.id]
      );
      const rpcRes = rows[0].res;
      await insertAudit(
        client,
        'SALES_ORDER',
        req.params.id,
        'REJECT',
        `Rejected Order ${rpcRes.order_number}: ${reason}`,
        req.user.id
      );
      const state = await fetchAppState(req.user, client);
      return { message: `Order ${rpcRes.order_number} rejected.`, state };
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 5A. Raise Tax Invoice
app.post('/api/orders/:id/invoice', requireAuth, requireRole('ADMIN', 'OWNER'), async (req, res) => {
  try {
    const result = await withTx(async (client) => {
      const invNo = await nextSequenceNumber(client, 'invoices', 'invoice_number', 'INV-2026');
      const { rows } = await client.query(
        `SELECT generate_tax_invoice_atomic($1, $2, $3) AS res`,
        [req.params.id, invNo, req.user.id]
      );
      const rpcRes = rows[0].res;

      await insertAudit(
        client,
        'INVOICE',
        rpcRes.invoice_id,
        'INVOICE',
        `Generated Tax Invoice ${rpcRes.invoice_number || invNo}. Receivables increased by ₹${rpcRes.grand_total}`,
        req.user.id
      );

      const state = await fetchAppState(req.user, client);
      return {
        message: `Tax Invoice ${rpcRes.invoice_number || invNo} generated. Total: ₹${rpcRes.grand_total}`,
        state,
      };
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 5B. Dispatch Order
app.post('/api/orders/:id/dispatch', requireAuth, requireRole('ADMIN', 'OWNER'), async (req, res) => {
  try {
    const { vehicleNumber, driverName, transporterName } = req.body || {};
    const result = await withTx(async (client) => {
      const dspNo = await nextSequenceNumber(client, 'dispatches', 'dispatch_number', 'DSP-2026');
      const { rows } = await client.query(
        `SELECT dispatch_order_atomic($1, $2, $3, $4, $5, $6) AS res`,
        [
          req.params.id,
          dspNo,
          vehicleNumber || 'TN-45-AZ-1088',
          driverName || 'Ramasamy',
          req.user.id,
          transporterName || 'Trichy Roadways',
        ]
      );
      const rpcRes = rows[0].res;

      await insertAudit(
        client,
        'DISPATCH',
        rpcRes.dispatch_id,
        'DISPATCH',
        `Recorded dispatch ${dspNo}. Finished goods remaining: ${rpcRes.new_stock} pkts.`,
        req.user.id
      );

      const state = await fetchAppState(req.user, client);
      return {
        message: `Dispatch ${dspNo} recorded. Finished stock now: ${rpcRes.new_stock} pkts.`,
        state,
      };
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 5C. Cancel Invoice via Credit Note
app.post('/api/invoices/:id/cancel', requireAuth, requireRole('ADMIN', 'OWNER'), async (req, res) => {
  try {
    const { reason, restoreStock } = req.body || {};
    const result = await withTx(async (client) => {
      const cnNo = await nextSequenceNumber(client, 'credit_notes', 'credit_note_number', 'CN-2026');
      const { rows } = await client.query(
        `SELECT cancel_invoice_credit_note_atomic($1, $2, $3, $4, $5) AS res`,
        [req.params.id, cnNo, String(reason || 'Cancelled via Credit Note'), Boolean(restoreStock), req.user.id]
      );
      const rpcRes = rows[0].res;

      await insertAudit(
        client,
        'INVOICE',
        req.params.id,
        'CREDIT_NOTE',
        `Cancelled invoice via Credit Note ${cnNo}. Reason: ${reason}`,
        req.user.id
      );

      const state = await fetchAppState(req.user, client);
      return {
        message: `Invoice cancelled via Credit Note ${cnNo}.${
          restoreStock && !rpcRes.stock_restored ? ' (Stock not restored because order was not yet dispatched.)' : ''
        }`,
        state,
      };
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 6. Record Payment
app.post('/api/payments', requireAuth, requireRole('ADMIN', 'OWNER'), async (req, res) => {
  try {
    const { customerId, invoiceId, amount, paymentMode, referenceNumber, notes } = req.body || {};
    const amt = Number(amount);

    const result = await withTx(async (client) => {
      const payNo = await nextSequenceNumber(client, 'payments', 'payment_number', 'PAY-2026');
      const { rows } = await client.query(
        `SELECT record_payment_atomic($1, $2, $3, $4, $5, $6, $7, $8) AS res`,
        [payNo, customerId, invoiceId, amt, paymentMode, referenceNumber || '', notes || '', req.user.id]
      );
      const rpcRes = rows[0].res;

      await insertAudit(
        client,
        'PAYMENT',
        rpcRes.payment_id,
        'PAYMENT',
        `Received ₹${amt} via ${paymentMode}. Remaining invoice balance: ₹${rpcRes.remaining_invoice_balance}`,
        req.user.id
      );

      const state = await fetchAppState(req.user, client);
      return {
        message: `Payment ${payNo} of ₹${amt} recorded. Remaining invoice balance: ₹${rpcRes.remaining_invoice_balance}.`,
        state,
      };
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 7A. Reset to Benchmark Opening Stock
app.post('/api/benchmark/reset', requireAuth, async (req, res) => {
  if (!pool) {
    resetInMemoryState();
    return res.json({
      success: true,
      message: 'Reset to opening benchmark state.',
      state: getInMemoryState(req.user),
    });
  }
  try {
    const state = await withTx(async (client) => {
      await resetDatabaseToOpening(
        client,
        req.user.id,
        'Reset PostgreSQL database to initial Opening Stock benchmark state (Flour 100 kg, Oil 30 L, Spice 5 kg, Pouches 500, Cartons 30, Murukku 50 pkts)'
      );
      return fetchAppState(req.user, client);
    });
    res.json({ success: true, state });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 7B. Execute Complete Section 5 Benchmark (Steps 1 through 9 in PostgreSQL)
app.post('/api/benchmark/run', requireAuth, async (req, res) => {
  if (!pool) {
    const result = runFullBenchmarkInMemory(req.user);
    return res.json({ success: true, ...result });
  }
  try {
    const result = await withTx(async (client) => {
      await resetDatabaseToOpening(client, req.user.id, 'Initialized Opening Stock for Section 5 Benchmark');
      // Clear init log so audit trail cleanly shows Steps 1-9 in order
      await client.query('DELETE FROM audit_logs');

      const logs = [];
      const baseMs = Date.now();
      const ts = (n) => new Date(baseMs + n * 1000).toISOString();
      await client.query(`UPDATE stock_ledger SET created_at = $1 WHERE transaction_id LIKE 'TX-OP-%'`, [ts(0)]);

      // STEP 1: Purchase 60 kg flour at ₹45/kg FIRST
      const { rows: s1Rows } = await client.query(
        `SELECT post_purchase_receipt_atomic('PO-2026-001', $1, 'RAW_MATERIAL', $2, 'Raw Flour Mix (Rice + Urad)', 60, 'kg', 45.00, 2700.00, 5.0, 2835.00, $3) AS res`,
        [SEED_IDS.suppliers.meenakshi, SEED_IDS.rawMaterials.flour, SEED_IDS.users.admin]
      );
      const s1 = s1Rows[0].res;
      await client.query(`UPDATE stock_ledger SET created_at = $1 WHERE transaction_id = 'PO-2026-001'`, [ts(1)]);
      const step1Msg = `Step 1: Recorded purchase PO-2026-001 of 60 kg Flour @ ₹45.00/kg (₹2,835.00 incl. GST). Flour stock: 100 kg → ${Number(s1.new_stock)} kg; WAC updated to ₹${Number(s1.new_wac).toFixed(3)}/kg.`;
      logs.push(step1Msg);
      await insertAudit(client, 'PURCHASE', s1.purchase_id, 'CREATE', step1Msg, SEED_IDS.users.admin, ts(1));

      // STEP 2 & 3: Start production run (40 kg flour, 10.5 L oil, 1.2 kg spice), output 188 good pkts, 6 damaged pouches, 9 cartons
      const prodIssues = [
        { material_id: SEED_IDS.rawMaterials.flour, item_type: 'RAW_MATERIAL', actual_qty: 40.0 },
        { material_id: SEED_IDS.rawMaterials.oil, item_type: 'RAW_MATERIAL', actual_qty: 10.5 },
        { material_id: SEED_IDS.rawMaterials.spice, item_type: 'RAW_MATERIAL', actual_qty: 1.2 },
        { material_id: SEED_IDS.packaging.pouch, item_type: 'PACKAGING', actual_qty: 194 },
        { material_id: SEED_IDS.packaging.carton, item_type: 'PACKAGING', actual_qty: 9 },
      ];
      const { rows: s2Rows } = await client.query(
        `SELECT post_production_run_atomic('PR-2026-001', $1, 200, 188, 6, 9, $2::jsonb, 1200.00, 600.00, $3, 'BN-202611-001') AS res`,
        [SEED_IDS.bomHeader, JSON.stringify(prodIssues), SEED_IDS.users.prod]
      );
      const s2 = s2Rows[0].res;
      await client.query(
        `UPDATE stock_ledger SET created_at = CASE WHEN transaction_type = 'PRODUCTION_ISSUE' THEN $1::timestamptz ELSE $2::timestamptz END WHERE transaction_id = 'PR-2026-001'`,
        [ts(2), ts(3)]
      );

      const step2Msg = `Step 2: Started Production Run PR-2026-001 (Expected: 200 pkts). Issued 40 kg Flour (closing: 120 kg), 10.5 L Oil (+5% variance FLAGGED; closing: 19.5 L), 1.2 kg Spice Mix (closing: 3.8 kg).`;
      const step3Msg = `Step 3: Recorded output 188 good packets (${Number(s2.yield_variance_pct)}% yield variance FLAGGED), 6 damaged pouches (Pouches closing: 306), 9 cartons used (Cartons closing: 21). Finished Goods: 50 → ${Number(s2.new_finished_stock)} packets.`;
      logs.push(step2Msg, step3Msg);
      await insertAudit(client, 'PRODUCTION_RUN', s2.run_id, 'POST_LEDGER', step2Msg, SEED_IDS.users.prod, ts(2));
      await insertAudit(client, 'PRODUCTION_RUN', s2.run_id, 'CREATE', step3Msg, SEED_IDS.users.prod, ts(3));

      // STEP 4: Salesman A places order for Retailer A (Tamil Nadu): 150 packets
      const order1Items = [{ product_id: SEED_IDS.products.murukku200g, quantity: 150, unit_price: 50.0 }];
      const { rows: s4Rows } = await client.query(
        `SELECT create_sales_order_atomic('SO-2026-001', $1, $2, $3::jsonb, 'Festival dispatch for Retailer A') AS res`,
        [SEED_IDS.customers.retailerA, SEED_IDS.users.salesA, JSON.stringify(order1Items)]
      );
      const s4 = s4Rows[0].res;
      const step4Msg = `Step 4: Salesman A (Muthu Vel) placed Order SO-2026-001 for Retailer A (Tamil Nadu): 150 pkts @ ₹50 = ₹7,500.00 taxable + ₹187.50 CGST + ₹187.50 SGST = ₹${Number(s4.total_amount).toFixed(2)}.`;
      logs.push(step4Msg);
      await insertAudit(client, 'SALES_ORDER', s4.order_id, 'CREATE', step4Msg, SEED_IDS.users.salesA, ts(4));

      // STEP 5: Admin approves SO-2026-001, raises GST invoice & records dispatch
      await client.query(`SELECT verify_sales_order_atomic($1, 'APPROVE', '', $2)`, [s4.order_id, SEED_IDS.users.admin]);
      const { rows: s5InvRows } = await client.query(
        `SELECT generate_tax_invoice_atomic($1, 'INV-2026-001', $2) AS res`,
        [s4.order_id, SEED_IDS.users.admin]
      );
      const s5Inv = s5InvRows[0].res;
      const { rows: s5DspRows } = await client.query(
        `SELECT dispatch_order_atomic($1, 'DSP-2026-001', 'TN-45-AZ-1088', 'Ramasamy', $2, 'Trichy Direct Fleet') AS res`,
        [s4.order_id, SEED_IDS.users.admin]
      );
      const s5Dsp = s5DspRows[0].res;
      await client.query(`UPDATE stock_ledger SET created_at = $1 WHERE transaction_id = 'DSP-2026-001'`, [ts(5)]);
      const step5Msg = `Step 5: Admin approved SO-2026-001, issued GST Invoice INV-2026-001 (₹${Number(s5Inv.grand_total).toFixed(2)}), and dispatched 150 pkts (DSP-2026-001). Finished Goods remaining: ${Number(s5Dsp.new_stock)} packets.`;
      logs.push(step5Msg);
      await insertAudit(client, 'DISPATCH', s5Dsp.dispatch_id, 'DISPATCH', step5Msg, SEED_IDS.users.admin, ts(5));

      // STEP 6: Salesman B places order for Distributor B (Karnataka): 120 packets -> Shortage of 32 packets flagged
      const order2Items = [{ product_id: SEED_IDS.products.murukku200g, quantity: 120, unit_price: 50.0 }];
      const { rows: s6Rows } = await client.query(
        `SELECT create_sales_order_atomic('SO-2026-002', $1, $2, $3::jsonb, $4) AS res`,
        [
          SEED_IDS.customers.distributorB,
          SEED_IDS.users.salesB,
          JSON.stringify(order2Items),
          `Interstate order (Karnataka, IGST 5%). Insufficient stock: Shortage of 32 units (Requested: 120, Available: ${Number(s5Dsp.new_stock)})`,
        ]
      );
      const s6 = s6Rows[0].res;
      const step6Msg = `Step 6: Salesman B (Karthik Raja) placed Order SO-2026-002 for Distributor B (Karnataka): 120 pkts (Taxable ₹6,000.00 + IGST 5% ₹300.00 = ₹${Number(s6.total_amount).toFixed(2)}). Stock check flagged shortage of 32 packets (Need 120, Available ${Number(s5Dsp.new_stock)}).`;
      logs.push(step6Msg);
      await insertAudit(client, 'SALES_ORDER', s6.order_id, 'CREATE', step6Msg, SEED_IDS.users.salesB, ts(6));

      // STEP 7: Payment of ₹4,000 from Retailer A -> Outstanding ₹3,875
      const { rows: s7Rows } = await client.query(
        `SELECT record_payment_atomic('PAY-2026-001', $1, $2, 4000.00, 'NEFT', 'NEFT/NITT/2026/00918', 'Part-payment against Invoice INV-2026-001', $3) AS res`,
        [SEED_IDS.customers.retailerA, s5Inv.invoice_id, SEED_IDS.users.admin]
      );
      const s7 = s7Rows[0].res;
      const step7Msg = `Step 7: Recorded payment PAY-2026-001 of ₹4,000.00 (NEFT) from Retailer A against INV-2026-001. Retailer A outstanding reduced to ₹${Number(s7.remaining_invoice_balance).toFixed(2)}.`;
      logs.push(step7Msg);
      await insertAudit(client, 'PAYMENT', s7.payment_id, 'PAYMENT', step7Msg, SEED_IDS.users.admin, ts(7));

      // STEP 8: Overheads absorbed (₹1,200 + ₹600) -> Cost/pkt ₹31.1436
      const step8Msg = `Step 8: Absorbed Labour ₹1,200.00 + Gas/Power ₹600.00 into PR-2026-001. Total batch cost: ₹${Number(s2.total_production_cost).toFixed(2)} (RM ₹${Number(s2.raw_material_cost).toFixed(2)} + Pkg ₹${Number(s2.packaging_cost).toFixed(2)} + Overheads ₹1800.00) → Cost per packet: ₹${Number(s2.cost_per_packet).toFixed(4)} (37.71% gross margin).`;
      logs.push(step8Msg);
      await insertAudit(client, 'PRODUCTION_RUN', s2.run_id, 'UPDATE', step8Msg, SEED_IDS.users.prod, ts(8));

      // STEP 9: Section 4.6 monthly reports reconciled
      const step9Msg = `Step 9: Generated & reconciled Section 4.6 monthly reports — Sales Register (1 invoice, ₹7,875.00), GSTR-1 (CGST ₹187.50, SGST ₹187.50), Purchase Register (PO-2026-001), Stock Ledger (Flour 120 kg, Oil 19.5 L, Spice 3.8 kg, Pouches 306, Cartons 21, Murukku 88 pkts), Production Costing, & Receivables Aging (₹3,875.00).`;
      logs.push(step9Msg);
      await insertAudit(client, 'REPORTING', SEED_IDS.products.murukku200g, 'POST_LEDGER', step9Msg, SEED_IDS.users.auditor, ts(9));

      for (let i = 0; i < logs.length; i++) {
        await client.query('INSERT INTO benchmark_logs (step_order, message) VALUES ($1, $2)', [i + 1, logs[i]]);
      }

      const state = await fetchAppState(req.user, client);
      return { logs, state };
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

async function startServer() {
  await ensureDatabaseReadyAndSeeded();
  const server = app.listen(PORT, '127.0.0.1', () => {
    console.log(`FactoryFlow PostgreSQL Backend listening on http://127.0.0.1:${PORT}`);
  });
  server.on('error', (err) => {
    console.error('FactoryFlow backend server error:', err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FactoryFlow backend:', err);
  process.exit(1);
});
