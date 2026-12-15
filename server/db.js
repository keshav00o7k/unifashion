const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'wearnova.db');
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      gender TEXT NOT NULL CHECK(gender IN ('Men', 'Women')),
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      original_price INTEGER,
      description TEXT NOT NULL,
      fabric TEXT DEFAULT '100% Premium Cotton',
      color TEXT DEFAULT 'Obsidian',
      featured INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_products_gender ON products(gender);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      is_primary INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_product_images_pid ON product_images(product_id);

    CREATE TABLE IF NOT EXISTS product_sizes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      size TEXT NOT NULL CHECK(size IN ('S', 'M', 'L', 'XL', 'XXL')),
      stock INTEGER NOT NULL DEFAULT 0,
      UNIQUE(product_id, size)
    );

    CREATE INDEX IF NOT EXISTS idx_product_sizes_pid ON product_sizes(product_id);

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      mobile_number TEXT NOT NULL,
      house_number TEXT NOT NULL,
      full_address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      landmark TEXT NOT NULL,
      total_amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'UPI_QR' CHECK(payment_method = 'UPI_QR'),
      upi_transaction_id TEXT NOT NULL,
      payment_proof_url TEXT,
      payment_verified INTEGER NOT NULL DEFAULT 0,
      verified_at TEXT,
      verification_note TEXT,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Payment Verified', 'Processing', 'Shipped', 'Delivered')),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_orders_order_id ON orders(order_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      product_image TEXT,
      size TEXT NOT NULL CHECK(size IN ('S', 'M', 'L', 'XL', 'XXL')),
      quantity INTEGER NOT NULL,
      unit_price INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      path TEXT NOT NULL,
      label TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(event_type);
    CREATE INDEX IF NOT EXISTS idx_analytics_session ON analytics_events(session_id);
    CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at);
  `);
}

initSchema();

function hydrateProducts(productRows) {
  if (!productRows || productRows.length === 0) return [];
  const ids = productRows.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');

  const images = db
    .prepare(
      `SELECT id, product_id, image_url, is_primary, sort_order
       FROM product_images
       WHERE product_id IN (${placeholders})
       ORDER BY is_primary DESC, sort_order ASC, id ASC`
    )
    .all(...ids);

  const sizes = db
    .prepare(
      `SELECT product_id, size, stock
       FROM product_sizes
       WHERE product_id IN (${placeholders})`
    )
    .all(...ids);

  const imgMap = new Map();
  for (const img of images) {
    if (!imgMap.has(img.product_id)) imgMap.set(img.product_id, []);
    imgMap.get(img.product_id).push(img);
  }

  const sizeOrder = ['S', 'M', 'L', 'XL', 'XXL'];
  const sizeMap = new Map();
  for (const s of sizes) {
    if (!sizeMap.has(s.product_id)) sizeMap.set(s.product_id, []);
    sizeMap.get(s.product_id).push({ size: s.size, stock: s.stock });
  }

  return productRows.map((p) => {
    const pSizes = (sizeMap.get(p.id) || []).sort(
      (a, b) => sizeOrder.indexOf(a.size) - sizeOrder.indexOf(b.size)
    );
    const totalStock = pSizes.reduce((sum, s) => sum + s.stock, 0);
    const pImages = imgMap.get(p.id) || [];
    return {
      ...p,
      images: pImages,
      primaryImage: pImages[0]?.image_url || '/images/placeholder-product.svg',
      sizes: pSizes,
      totalStock,
    };
  });
}

function getStoreSettings() {
  const rows = db.prepare('SELECT key, value FROM store_settings').all();
  const settings = {
    upi_id: 'divyadav@fam',
    merchant_name: 'WearNova Fashion',
    upi_qr_url: '/uploads/qr/wearnova-upi-qr.jpeg',
  };
  for (const row of rows) {
    settings[row.key] = row.value;
  }
  return settings;
}

module.exports = {
  db,
  hydrateProducts,
  getStoreSettings,
};

