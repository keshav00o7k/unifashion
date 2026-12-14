const express = require('express');
const crypto = require('crypto');
const { db, hydrateProducts, getStoreSettings } = require('../db');
const { uploadProofImage } = require('../upload');

const router = express.Router();

const ALLOWED_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

router.get('/store-info', (_req, res) => {
  const settings = getStoreSettings();
  res.json({
    brand: 'WearNova',
    codEnabled: false,
    paymentMethod: 'UPI_QR',
    upiId: settings.upi_id,
    merchantName: settings.merchant_name,
    upiQrUrl: settings.upi_qr_url,
  });
});

router.get('/products/categories', (req, res) => {
  const { gender } = req.query;
  let rows;
  if (gender === 'Men' || gender === 'Women') {
    rows = db
      .prepare('SELECT DISTINCT category FROM products WHERE active = 1 AND gender = ? ORDER BY category ASC')
      .all(gender);
  } else {
    rows = db
      .prepare('SELECT DISTINCT category FROM products WHERE active = 1 ORDER BY category ASC')
      .all();
  }
  res.json({ categories: rows.map((r) => r.category) });
});

router.get('/products', (req, res) => {
  const {
    gender,
    category,
    size,
    search,
    minPrice,
    maxPrice,
    featured,
    sort = 'newest',
    page = '1',
    limit = '24',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(120, Math.max(1, parseInt(limit, 10) || 24));
  const offset = (pageNum - 1) * limitNum;

  const conditions = ['p.active = 1'];
  const params = [];

  if (gender === 'Men' || gender === 'Women') {
    conditions.push('p.gender = ?');
    params.push(gender);
  }
  if (category) {
    conditions.push('p.category = ?');
    params.push(category);
  }
  if (featured === '1' || featured === 'true') {
    conditions.push('p.featured = 1');
  }
  if (minPrice !== undefined && minPrice !== '') {
    const minP = Number(minPrice);
    if (!Number.isNaN(minP)) {
      conditions.push('p.price >= ?');
      params.push(minP);
    }
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    const maxP = Number(maxPrice);
    if (!Number.isNaN(maxP)) {
      conditions.push('p.price <= ?');
      params.push(maxP);
    }
  }
  if (search && String(search).trim()) {
    const q = `%${String(search).trim()}%`;
    conditions.push('(p.name LIKE ? OR p.category LIKE ? OR p.description LIKE ? OR p.color LIKE ? OR p.sku LIKE ?)');
    params.push(q, q, q, q, q);
  }
  if (size && ALLOWED_SIZES.includes(size)) {
    conditions.push(
      'EXISTS (SELECT 1 FROM product_sizes ps WHERE ps.product_id = p.id AND ps.size = ? AND ps.stock > 0)'
    );
    params.push(size);
  }

  let orderBy = 'p.id DESC';
  if (sort === 'price_asc') orderBy = 'p.price ASC, p.id DESC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC, p.id DESC';
  else if (sort === 'featured') orderBy = 'p.featured DESC, p.id DESC';

  const whereClause = conditions.join(' AND ');

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM products p WHERE ${whereClause}`)
    .get(...params);

  const rows = db
    .prepare(`SELECT p.* FROM products p WHERE ${whereClause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, limitNum, offset);

  const products = hydrateProducts(rows);

  res.json({
    products,
    pagination: {
      total: totalRow.total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(totalRow.total / limitNum)),
    },
  });
});

router.get('/products/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  const [product] = hydrateProducts([row]);
  res.json({ product });
});

router.post('/orders', uploadProofImage.single('paymentProof'), (req, res) => {
  try {
    const body = req.body || {};

    // Strictly reject any attempt to use COD
    if (body.paymentMethod && body.paymentMethod !== 'UPI_QR') {
      return res.status(400).json({
        error: 'Cash on Delivery (COD) is disabled. Only UPI QR payment is accepted.',
      });
    }

    const requiredFields = [
      ['fullName', 'Full Name'],
      ['mobileNumber', 'Mobile Number'],
      ['houseNumber', 'House Number'],
      ['fullAddress', 'Full Delivery Address'],
      ['city', 'City'],
      ['state', 'State'],
      ['pinCode', 'PIN Code'],
      ['landmark', 'Landmark'],
      ['upiTransactionId', 'UPI Transaction / Reference ID'],
    ];

    for (const [key, label] of requiredFields) {
      if (!body[key] || !String(body[key]).trim()) {
        return res.status(400).json({ error: `${label} is required.` });
      }
    }

    const mobile = String(body.mobileNumber).trim().replace(/\s+/g, '');
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }

    const pinCode = String(body.pinCode).trim();
    if (!/^\d{6}$/.test(pinCode)) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit PIN Code.' });
    }

    const upiTxnId = String(body.upiTransactionId).trim();
    if (upiTxnId.length < 8 || upiTxnId.length > 40) {
      return res.status(400).json({
        error: 'Please enter a valid UPI Transaction / Reference ID (UTR, 8–40 characters).',
      });
    }

    let items = body.items;
    if (typeof items === 'string') {
      items = JSON.parse(items);
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    const proofUrl = req.file ? `/uploads/proofs/${req.file.filename}` : null;

    // Generate unique Order ID: WN-YYYYMMDD-XXXX
    const now = new Date();
    const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
    const orderId = `WN-${datePart}-${randPart}`;

    let totalAmount = 0;
    const validatedItems = [];

    db.exec('BEGIN');
    try {
      for (const item of items) {
        const productId = Number(item.productId);
        const size = String(item.size || '').toUpperCase();
        const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);

        if (!ALLOWED_SIZES.includes(size)) {
          throw new Error(`Invalid size "${size}". Allowed sizes: S, M, L, XL, XXL.`);
        }

        const product = db
          .prepare('SELECT id, name, price, active FROM products WHERE id = ?')
          .get(productId);
        if (!product || !product.active) {
          throw new Error('One or more products in your cart are no longer available.');
        }

        const sizeRow = db
          .prepare('SELECT stock FROM product_sizes WHERE product_id = ? AND size = ?')
          .get(productId, size);
        if (!sizeRow || sizeRow.stock < quantity) {
          throw new Error(`Insufficient stock for "${product.name}" (Size ${size}).`);
        }

        const primaryImg = db
          .prepare(
            'SELECT image_url FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC LIMIT 1'
          )
          .get(productId);

        db.prepare('UPDATE product_sizes SET stock = stock - ? WHERE product_id = ? AND size = ?').run(
          quantity,
          productId,
          size
        );

        totalAmount += product.price * quantity;
        validatedItems.push({
          productId,
          productName: product.name,
          productImage: primaryImg ? primaryImg.image_url : null,
          size,
          quantity,
          unitPrice: product.price,
        });
      }

      // IMPORTANT: Order is ALWAYS created as status='Pending', payment_verified=0.
      // Never auto-mark as paid even if a screenshot is uploaded.
      db.prepare(`
        INSERT INTO orders (
          order_id, full_name, mobile_number, house_number, full_address,
          city, state, pin_code, landmark, total_amount, payment_method,
          upi_transaction_id, payment_proof_url, payment_verified, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UPI_QR', ?, ?, 0, 'Pending')
      `).run(
        orderId,
        String(body.fullName).trim(),
        mobile,
        String(body.houseNumber).trim(),
        String(body.fullAddress).trim(),
        String(body.city).trim(),
        String(body.state).trim(),
        pinCode,
        String(body.landmark).trim(),
        totalAmount,
        upiTxnId,
        proofUrl
      );

      const insertOrderItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, product_image, size, quantity, unit_price)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const vi of validatedItems) {
        insertOrderItem.run(
          orderId,
          vi.productId,
          vi.productName,
          vi.productImage,
          vi.size,
          vi.quantity,
          vi.unitPrice
        );
      }

      db.exec('COMMIT');
    } catch (innerErr) {
      db.exec('ROLLBACK');
      return res.status(400).json({ error: innerErr.message });
    }

    res.status(201).json({
      orderId,
      status: 'Pending',
      paymentVerified: false,
      totalAmount,
      message:
        'Order submitted successfully. Payment is currently Pending Verification and your order will be confirmed only after our team verifies your UPI transaction.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to place order.' });
  }
});

router.get('/orders/track', (req, res) => {
  const { orderId, mobile } = req.query;
  if (!orderId || !mobile) {
    return res.status(400).json({ error: 'Order ID and Mobile Number are required.' });
  }

  const cleanMobile = String(mobile).trim().replace(/\s+/g, '');
  const order = db
    .prepare('SELECT * FROM orders WHERE order_id = ? AND mobile_number = ?')
    .get(String(orderId).trim(), cleanMobile);

  if (!order) {
    return res.status(404).json({ error: 'No matching order found. Please check your Order ID and Mobile Number.' });
  }

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.order_id);

  res.json({
    order: {
      orderId: order.order_id,
      fullName: order.full_name,
      mobileNumber: order.mobile_number,
      houseNumber: order.house_number,
      fullAddress: order.full_address,
      city: order.city,
      state: order.state,
      pinCode: order.pin_code,
      landmark: order.landmark,
      totalAmount: order.total_amount,
      paymentMethod: order.payment_method,
      upiTransactionId: order.upi_transaction_id,
      paymentVerified: Boolean(order.payment_verified),
      verifiedAt: order.verified_at,
      status: order.status,
      createdAt: order.created_at,
      items,
    },
  });
});

module.exports = router;

