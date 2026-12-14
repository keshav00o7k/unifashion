const express = require('express');
const fs = require('fs');
const path = require('path');
const { db, hydrateProducts, getStoreSettings } = require('../db');
const { COOKIE_NAME, verifyPassword, signToken, requireAdmin } = require('../auth');
const { uploadProductImages, uploadQrImage, UPLOAD_ROOT } = require('../upload');

const router = express.Router();

const ALLOWED_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const ALLOWED_STATUSES = ['Pending', 'Payment Verified', 'Processing', 'Shipped', 'Delivered'];

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(String(email).trim().toLowerCase());
  if (!admin || !verifyPassword(String(password), admin.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signToken({
    adminId: admin.id,
    email: admin.email,
    name: admin.name,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  });

  res.json({
    admin: { id: admin.id, email: admin.email, name: admin.name },
  });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({
    admin: { id: req.admin.adminId, email: req.admin.email, name: req.admin.name },
  });
});

router.get('/stats', requireAdmin, (_req, res) => {
  const totalProducts = db.prepare('SELECT COUNT(*) as c FROM products WHERE active = 1').get().c;
  const totalImages = db.prepare('SELECT COUNT(*) as c FROM product_images').get().c;
  const totalOrders = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const pendingOrders = db.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'Pending'").get().c;
  const verifiedRevenue = db
    .prepare('SELECT COALESCE(SUM(total_amount), 0) as s FROM orders WHERE payment_verified = 1')
    .get().s;
  const lowStockCount = db
    .prepare('SELECT COUNT(DISTINCT product_id) as c FROM product_sizes WHERE stock <= 5')
    .get().c;

  res.json({
    totalProducts,
    totalImages,
    totalOrders,
    pendingOrders,
    verifiedRevenue,
    lowStockCount,
  });
});

router.get('/products', requireAdmin, (req, res) => {
  const { search = '', gender = '', page = '1', limit = '30' } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 30));
  const offset = (pageNum - 1) * limitNum;

  const conditions = ['1=1'];
  const params = [];

  if (gender === 'Men' || gender === 'Women') {
    conditions.push('gender = ?');
    params.push(gender);
  }
  if (search.trim()) {
    const q = `%${search.trim()}%`;
    conditions.push('(name LIKE ? OR sku LIKE ? OR category LIKE ?)');
    params.push(q, q, q);
  }

  const where = conditions.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) as c FROM products WHERE ${where}`).get(...params).c;
  const rows = db
    .prepare(`SELECT * FROM products WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`)
    .all(...params, limitNum, offset);

  res.json({
    products: hydrateProducts(rows),
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

router.post('/products', requireAdmin, uploadProductImages.array('images', 120), (req, res) => {
  try {
    const body = req.body || {};
    const { name, gender, category, price, originalPrice, description, fabric, color, featured, sku } = body;

    if (!name || !gender || !category || !price || !description) {
      return res.status(400).json({ error: 'Name, gender, category, price, and description are required.' });
    }
    if (gender !== 'Men' && gender !== 'Women') {
      return res.status(400).json({ error: 'Gender must be Men or Women.' });
    }

    let sizeStock = {};
    if (body.sizes) {
      sizeStock = typeof body.sizes === 'string' ? JSON.parse(body.sizes) : body.sizes;
    }

    const generatedSku =
      sku && String(sku).trim()
        ? String(sku).trim().toUpperCase()
        : `WN-${gender === 'Men' ? 'M' : 'W'}-${Date.now().toString().slice(-6)}`;

    let productId;
    db.exec('BEGIN');
    try {
      const result = db
        .prepare(
          `INSERT INTO products (sku, name, gender, category, price, original_price, description, fabric, color, featured, active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
        )
        .run(
          generatedSku,
          String(name).trim(),
          gender,
          String(category).trim(),
          Math.max(1, parseInt(price, 10)),
          originalPrice ? parseInt(originalPrice, 10) : null,
          String(description).trim(),
          fabric ? String(fabric).trim() : '100% Premium Cotton',
          color ? String(color).trim() : 'Obsidian',
          featured === 'true' || featured === '1' || featured === true ? 1 : 0
        );
      productId = Number(result.lastInsertRowid);

      const insertSize = db.prepare('INSERT INTO product_sizes (product_id, size, stock) VALUES (?, ?, ?)');
      for (const s of ALLOWED_SIZES) {
        const stockVal = Math.max(0, parseInt(sizeStock[s] ?? body[`stock_${s}`] ?? 10, 10) || 0);
        insertSize.run(productId, s, stockVal);
      }

      const files = req.files || [];
      const insertImg = db.prepare(
        'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)'
      );
      files.forEach((f, idx) => {
        insertImg.run(productId, `/uploads/products/${f.filename}`, idx === 0 ? 1 : 0, idx);
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      return res.status(400).json({ error: err.message });
    }

    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    res.status(201).json({ product: hydrateProducts([created])[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/products/:id', requireAdmin, (req, res) => {
  const productId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!existing) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const body = req.body || {};
  const name = body.name !== undefined ? String(body.name).trim() : existing.name;
  const gender = body.gender === 'Men' || body.gender === 'Women' ? body.gender : existing.gender;
  const category = body.category !== undefined ? String(body.category).trim() : existing.category;
  const price = body.price !== undefined ? Math.max(1, parseInt(body.price, 10)) : existing.price;
  const originalPrice =
    body.originalPrice !== undefined
      ? body.originalPrice
        ? parseInt(body.originalPrice, 10)
        : null
      : existing.original_price;
  const description = body.description !== undefined ? String(body.description).trim() : existing.description;
  const fabric = body.fabric !== undefined ? String(body.fabric).trim() : existing.fabric;
  const color = body.color !== undefined ? String(body.color).trim() : existing.color;
  const featured = body.featured !== undefined ? (body.featured ? 1 : 0) : existing.featured;
  const active = body.active !== undefined ? (body.active ? 1 : 0) : existing.active;

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE products
       SET name = ?, gender = ?, category = ?, price = ?, original_price = ?,
           description = ?, fabric = ?, color = ?, featured = ?, active = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(name, gender, category, price, originalPrice, description, fabric, color, featured, active, productId);

    if (body.sizes && typeof body.sizes === 'object') {
      const upsertSize = db.prepare(`
        INSERT INTO product_sizes (product_id, size, stock) VALUES (?, ?, ?)
        ON CONFLICT(product_id, size) DO UPDATE SET stock = excluded.stock
      `);
      for (const s of ALLOWED_SIZES) {
        if (body.sizes[s] !== undefined) {
          upsertSize.run(productId, s, Math.max(0, parseInt(body.sizes[s], 10) || 0));
        }
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    return res.status(400).json({ error: err.message });
  }

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  res.json({ product: hydrateProducts([updated])[0] });
});

router.delete('/products/:id', requireAdmin, (req, res) => {
  const productId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!existing) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const imgs = db.prepare('SELECT image_url FROM product_images WHERE product_id = ?').all(productId);
  db.prepare('DELETE FROM products WHERE id = ?').run(productId);

  for (const img of imgs) {
    if (img.image_url.startsWith('/uploads/')) {
      const fullPath = path.join(UPLOAD_ROOT, img.image_url.replace('/uploads/', ''));
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // ignore file cleanup errors
        }
      }
    }
  }

  res.json({ ok: true });
});

router.post('/products/:id/images', requireAdmin, uploadProductImages.array('images', 120), (req, res) => {
  const productId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!existing) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const files = req.files || [];
  if (files.length === 0) {
    return res.status(400).json({ error: 'Please select at least one image file to upload.' });
  }

  const currentMax = db
    .prepare('SELECT COALESCE(MAX(sort_order), -1) as m, COUNT(*) as c FROM product_images WHERE product_id = ?')
    .get(productId);

  const insertImg = db.prepare(
    'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?, ?, ?, ?)'
  );

  files.forEach((f, idx) => {
    const isPrimary = currentMax.c === 0 && idx === 0 ? 1 : 0;
    insertImg.run(productId, `/uploads/products/${f.filename}`, isPrimary, currentMax.m + 1 + idx);
  });

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  res.json({ product: hydrateProducts([updated])[0] });
});

router.delete('/products/:id/images/:imageId', requireAdmin, (req, res) => {
  const productId = Number(req.params.id);
  const imageId = Number(req.params.imageId);
  const img = db
    .prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?')
    .get(imageId, productId);

  if (!img) {
    return res.status(404).json({ error: 'Image not found.' });
  }

  db.prepare('DELETE FROM product_images WHERE id = ?').run(imageId);

  if (img.image_url.startsWith('/uploads/')) {
    const fullPath = path.join(UPLOAD_ROOT, img.image_url.replace('/uploads/', ''));
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch {
        // ignore
      }
    }
  }

  if (img.is_primary) {
    const nextImg = db
      .prepare('SELECT id FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1')
      .get(productId);
    if (nextImg) {
      db.prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?').run(nextImg.id);
    }
  }

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  res.json({ product: hydrateProducts([updated])[0] });
});

router.patch('/products/:id/images/:imageId/primary', requireAdmin, (req, res) => {
  const productId = Number(req.params.id);
  const imageId = Number(req.params.imageId);
  const img = db
    .prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?')
    .get(imageId, productId);

  if (!img) {
    return res.status(404).json({ error: 'Image not found.' });
  }

  db.prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = ?').run(productId);
  db.prepare('UPDATE product_images SET is_primary = 1 WHERE id = ?').run(imageId);

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  res.json({ product: hydrateProducts([updated])[0] });
});

// Orders Management
router.get('/orders', requireAdmin, (req, res) => {
  const { status = '', search = '' } = req.query;
  const conditions = ['1=1'];
  const params = [];

  if (status && ALLOWED_STATUSES.includes(status)) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (search.trim()) {
    const q = `%${search.trim()}%`;
    conditions.push('(order_id LIKE ? OR full_name LIKE ? OR mobile_number LIKE ? OR upi_transaction_id LIKE ?)');
    params.push(q, q, q, q);
  }

  const rows = db
    .prepare(`SELECT * FROM orders WHERE ${conditions.join(' AND ')} ORDER BY id DESC`)
    .all(...params);

  const orders = rows.map((o) => {
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.order_id);
    return { ...o, payment_verified: Boolean(o.payment_verified), items };
  });

  res.json({ orders });
});

router.patch('/orders/:orderId/verify-payment', requireAdmin, (req, res) => {
  const { orderId } = req.params;
  const { note = '' } = req.body || {};

  const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  const nextStatus = order.status === 'Pending' ? 'Payment Verified' : order.status;
  db.prepare(`
    UPDATE orders
    SET payment_verified = 1,
        verified_at = CURRENT_TIMESTAMP,
        verification_note = ?,
        status = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE order_id = ?
  `).run(String(note).trim() || `Verified by ${req.admin.email}`, nextStatus, orderId);

  const updated = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  res.json({ order: { ...updated, payment_verified: Boolean(updated.payment_verified), items } });
});

router.patch('/orders/:orderId/status', requireAdmin, (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body || {};

  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}` });
  }

  const order = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  // Enforce genuine payment verification before advancing beyond Pending
  if (status !== 'Pending' && !order.payment_verified) {
    return res.status(400).json({
      error: 'Payment must be genuinely verified before moving order to Processing, Shipped, or Delivered.',
    });
  }

  db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE order_id = ?').run(
    status,
    orderId
  );

  const updated = db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  res.json({ order: { ...updated, payment_verified: Boolean(updated.payment_verified), items } });
});

// Store & UPI QR Settings
router.get('/settings', requireAdmin, (_req, res) => {
  res.json({ settings: getStoreSettings(), codEnabled: false });
});

router.post('/settings/upi', requireAdmin, uploadQrImage.single('qrImage'), (req, res) => {
  const { upiId, merchantName } = req.body || {};
  const upsert = db.prepare(`
    INSERT INTO store_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `);

  if (upiId && String(upiId).trim()) {
    upsert.run('upi_id', String(upiId).trim());
  }
  if (merchantName && String(merchantName).trim()) {
    upsert.run('merchant_name', String(merchantName).trim());
  }
  if (req.file) {
    upsert.run('upi_qr_url', `/uploads/qr/${req.file.filename}`);
  }

  res.json({ settings: getStoreSettings() });
});

module.exports = router;

