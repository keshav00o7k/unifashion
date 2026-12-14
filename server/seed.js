const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { db } = require('./db');
const { hashPassword } = require('./auth');
const { PRODUCT_UPLOAD_DIR, QR_UPLOAD_DIR } = require('./upload');

const WOMEN_TOPWEAR_NAMES = [
  'Atelier Silk Draped Blouse',
  'Milanese Satin Cowl Top',
  'Ivory Poplin Tie-Neck Shirt',
  'Obsidian Ribbed Knit Top',
  'Sculpted Corset Peplum Top',
  'Sovereign Organza Sleeve Blouse',
  'Minimalist Square-Neck Top',
  'Cashmere-Blend Mock-Neck Top',
  'Vanguard Asymmetric Wrap Top',
  'Heritage Pleated Satin Camisole',
  'Luxe Ruched Jersey Top',
  'Monolith Halter Neck Blouse',
  'Noir Velvet Evening Top',
  'Classic Mandarin Collar Tunic',
  'Studio Cropped Poplin Shirt',
  'Bespoke Embroidered Linen Top',
  'Drape Chiffon Bell-Sleeve Top',
  'Textured Boucle Crop Top',
  'Modernist Twist-Front Top',
  'Signature Lace-Trim Blouse',
  'Alabaster Satin Bow Top',
  'Espresso Ribbed Bodysuit',
  'Olive Relaxed Resort Shirt',
  'Camel Structured Vest Top',
  'Midnight Silk Kimono Top',
  'Pearl-Buttoned Knit Cardigan',
  'Slanted Shoulder Rib Top',
  'Fluted Sleeve Studio Blouse',
  'Tailored Crepe Peplum Top',
  'Velvet Draped Studio Blouse',
  'Silk Georgette Ruched Blouse',
  'Champagne Satin Bias Top',
  'Sculpted Puff-Sleeve Poplin Top',
  'Minimalist Boat-Neck Knit Top',
  'Ivory Asymmetric Drape Tunic',
  'Obsidian Lace-Inset Shirt',
  'Atelier Ribbed Off-Shoulder Top',
  'Milanese Tie-Waist Wrap Blouse',
  'Sovereign Organza Collar Top',
  'Classic Pleated Chiffon Top',
  'Espresso Belted Linen Blouse',
  'Modernist High-Neck Satin Top',
  'Vanguard Pintuck Studio Shirt',
  'Heritage Crochet-Trim Blouse',
  'Bespoke Metallic Thread Top',
];

const MEN_TOPWEAR_NAMES = [
  'Atelier Heavyweight Oversized Tee',
  'Milanese Mandarin Collar Shirt',
  'Sovereign Mercerized Knit Polo',
  'Obsidian Structured Twill Overshirt',
  'Crisp Poplin Tailored Dress Shirt',
  'Minimalist Supima Mock-Neck Tee',
  'Heritage Oxford Button-Down Shirt',
  'Studio Relaxed Drop-Shoulder Tee',
  'Linen Resort Camp-Collar Shirt',
  'Vanguard Waffle-Knit Pullover',
  'Monolith Ribbed Henley Tee',
  'Noir Brushed Flannel Overshirt',
  'Bespoke Textured Jacquard Polo',
  'Classic Pima Cotton Crewneck',
  'Drape Silk-Blend Evening Shirt',
  'Structured Cuban-Collar Resort Shirt',
  'Atelier Mercerized Mock-Neck Tee',
  'Minimalist Heavyweight Boxy Tee',
  'Sovereign Textured Knit Overshirt',
  'Obsidian Jacquard Camp Shirt',
  'Milanese Fine-Gauge Polo',
  'Heritage Brushed Twill Shirt',
  'Vanguard Drop-Shoulder Crew Tee',
  'Studio Mandarin Linen Shirt',
  'Bespoke Ribbed Quarter-Zip Top',
  'Noir Tailored Slim Dress Shirt',
];

const MEN_LOWERWEAR_NAMES = [
  'Tailored Pleated Chino Trouser',
  'Structured Tapered Studio Pant',
  'Minimalist Wide-Leg Wool Trouser',
  'Sovereign Relaxed Linen Pant',
  'Obsidian Selvedge Straight Jean',
  'Heritage Double-Pleat Formal Slack',
  'Vanguard Structured Cargo Trouser',
  'Studio Cropped Ankle Chino',
  'Classic Washed Indigo Denim',
  'Bespoke Drawstring Lounge Trouser',
];

const WOMEN_LOWERWEAR_NAMES = [
  'Tailored High-Waist Wide Trouser',
  'Pleated Fluid Palazzo Pant',
  'Structured Flare Studio Trouser',
  'Minimalist Cigarette Ankle Pant',
  'Belted Paperbag Linen Trouser',
  'Sovereign Crepe Culotte',
  'Obsidian Straight-Leg Trouser',
  'Heritage Double-Pleat Slack',
  'Ivory Relaxed Drawstring Pant',
  'Vanguard Cargo Tailored Pant',
  'Satin Trim Evening Trouser',
  'Classic High-Rise Bootcut Pant',
  'Milanese Cropped Tailored Pant',
  'Bespoke Wide-Leg Chino',
  'Drape Split-Hem Lounge Pant',
  'Textured Ribbed Flare Trouser',
  'Studio Tapered Formal Pant',
];

const COLORS = ['Obsidian', 'Alabaster', 'Camel', 'Ivory', 'Espresso', 'Olive', 'Slate', 'Midnight'];

async function seedDatabase() {
  // 1. Seed default Admin
  const adminCount = db.prepare('SELECT COUNT(*) as c FROM admins').get().c;
  if (adminCount === 0) {
    const hash = hashPassword('WearNova@2026');
    db.prepare('INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)').run(
      'admin@wearnova.in',
      'WearNova Admin',
      hash
    );
    console.log('Seeded default admin: admin@wearnova.in / WearNova@2026');
  }

  // 2. Seed UPI QR & Store Settings
  const existingQrs = fs
    .readdirSync(QR_UPLOAD_DIR)
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f));
  let qrUrl = '/uploads/qr/wearnova-upi-qr.png';
  if (existingQrs.length > 0) {
    const customQr = existingQrs.find((f) => f !== 'wearnova-upi-qr.png') || existingQrs[0];
    qrUrl = `/uploads/qr/${customQr}`;
  } else {
    const qrFilePath = path.join(QR_UPLOAD_DIR, 'wearnova-upi-qr.png');
    const upiUri = 'upi://pay?pa=wearnova@upi&pn=WearNova%20Fashion&cu=INR';
    await QRCode.toFile(qrFilePath, upiUri, {
      width: 420,
      margin: 2,
      color: { dark: '#111111', light: '#FFFFFF' },
    });
  }

  const upsertSetting = db.prepare(`
    INSERT INTO store_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO NOTHING
  `);
  upsertSetting.run('upi_id', 'wearnova@upi');
  upsertSetting.run('merchant_name', 'WearNova Fashion');
  upsertSetting.run('upi_qr_url', qrUrl);

  // 3. Seed Women's Topwear (499/599/699) & Lowerwear (499/599) ONLY if DB has 0 products
  const prodCount = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  if (prodCount > 0) {
    console.log(`Database already has ${prodCount} products. Skipping product seed.`);
    return;
  }

  const topDir = path.join(PRODUCT_UPLOAD_DIR, 'women', 'topwaer');
  const lowDir = path.join(PRODUCT_UPLOAD_DIR, 'women', 'lowerwaer');

  const topFiles = fs.existsSync(topDir)
    ? fs.readdirSync(topDir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort()
    : [];
  const lowFiles = fs.existsSync(lowDir)
    ? fs.readdirSync(lowDir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort()
    : [];

  if (topFiles.length === 0 && lowFiles.length === 0) {
    console.log('No women product images found to seed.');
    return;
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (sku, name, gender, category, price, original_price, description, fabric, color, featured, active)
    VALUES (?, ?, 'Women', ?, ?, NULL, ?, ?, ?, ?, 1)
  `);
  const insertImage = db.prepare(`
    INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
    VALUES (?, ?, 1, 0)
  `);
  const insertSize = db.prepare(`
    INSERT INTO product_sizes (product_id, size, stock)
    VALUES (?, ?, ?)
  `);

  const topPrices = [499, 599, 699];
  const lowPrices = [499, 599];
  const sizes = ['S', 'M', 'L', 'XL', 'XXL'];

  db.exec('BEGIN');
  try {
    topFiles.forEach((file, idx) => {
      const name = WOMEN_TOPWEAR_NAMES[idx % WOMEN_TOPWEAR_NAMES.length];
      const sku = `WN-W-TOP-${String(idx + 1).padStart(3, '0')}`;
      const price = topPrices[idx % topPrices.length];
      const color = COLORS[idx % COLORS.length];
      const featured = idx < 8 ? 1 : 0;
      const description = `${name} from WearNova's Women's Topwear collection. Tailored for effortless everyday elegance and all-season comfort.`;

      const res = insertProduct.run(sku, name, 'Topwear', price, description, 'Premium Cotton & Silk Blend', color, featured);
      const productId = Number(res.lastInsertRowid);
      insertImage.run(productId, `/uploads/products/women/topwaer/${file}`);
      sizes.forEach((s, sIdx) => insertSize.run(productId, s, 10 + ((idx + sIdx) % 10)));
    });

    lowFiles.forEach((file, idx) => {
      const name = WOMEN_LOWERWEAR_NAMES[idx % WOMEN_LOWERWEAR_NAMES.length];
      const sku = `WN-W-LOW-${String(idx + 1).padStart(3, '0')}`;
      const price = lowPrices[idx % lowPrices.length];
      const color = COLORS[(idx + 2) % COLORS.length];
      const featured = idx < 4 ? 1 : 0;
      const description = `${name} from WearNova's Women's Lowerwear collection. Designed with a flattering high-rise silhouette and breathable drape.`;

      const res = insertProduct.run(sku, name, 'Lowerwear', price, description, 'Structured Crepe & Cotton Twill', color, featured);
      const productId = Number(res.lastInsertRowid);
      insertImage.run(productId, `/uploads/products/women/lowerwaer/${file}`);
      sizes.forEach((s, sIdx) => insertSize.run(productId, s, 10 + ((idx + sIdx) % 10)));
    });

    const menTopDir = path.join(PRODUCT_UPLOAD_DIR, 'mens', 'topwear');
    const menLowDir = path.join(PRODUCT_UPLOAD_DIR, 'mens', 'lowerwear');
    const menTopFiles = fs.existsSync(menTopDir)
      ? fs.readdirSync(menTopDir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort()
      : [];
    const menLowFiles = fs.existsSync(menLowDir)
      ? fs.readdirSync(menLowDir).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)).sort()
      : [];

    const insertMenProduct = db.prepare(`
      INSERT INTO products (sku, name, gender, category, price, original_price, description, fabric, color, featured, active)
      VALUES (?, ?, 'Men', ?, ?, NULL, ?, ?, ?, ?, 1)
    `);

    menTopFiles.forEach((file, idx) => {
      const name = MEN_TOPWEAR_NAMES[idx % MEN_TOPWEAR_NAMES.length];
      const sku = `WN-M-TOP-${String(idx + 1).padStart(3, '0')}`;
      const price = topPrices[idx % topPrices.length];
      const color = COLORS[idx % COLORS.length];
      const featured = idx < 6 ? 1 : 0;
      const description = `Crafted for modern tailoring, the ${name} elevates WearNova's Men's Topwear edit with breathable structure, reinforced seams, and an effortless all-day drape.`;

      const res = insertMenProduct.run(sku, name, 'Topwear', price, description, '280GSM Organic Cotton & Twill', color, featured);
      const productId = Number(res.lastInsertRowid);
      insertImage.run(productId, `/uploads/products/mens/topwear/${file}`);
      sizes.forEach((s, sIdx) => insertSize.run(productId, s, 10 + ((idx + sIdx) % 10)));
    });

    menLowFiles.forEach((file, idx) => {
      const name = MEN_LOWERWEAR_NAMES[idx % MEN_LOWERWEAR_NAMES.length];
      const sku = `WN-M-LOW-${String(idx + 1).padStart(3, '0')}`;
      const price = lowPrices[idx % lowPrices.length];
      const color = COLORS[(idx + 3) % COLORS.length];
      const featured = idx < 4 ? 1 : 0;
      const description = `Engineered for sharp everyday comfort, the ${name} from WearNova's Men's Lowerwear line pairs a clean tailored cut with durable all-season fabric.`;

      const res = insertMenProduct.run(sku, name, 'Lowerwear', price, description, 'Stretch Cotton Twill & Denim', color, featured);
      const productId = Number(res.lastInsertRowid);
      insertImage.run(productId, `/uploads/products/mens/lowerwear/${file}`);
      sizes.forEach((s, sIdx) => insertSize.run(productId, s, 10 + ((idx + sIdx) % 10)));
    });

    db.exec('COMMIT');
    console.log(
      `Seeded Women (${topFiles.length} Topwear, ${lowFiles.length} Lowerwear) & Men (${menTopFiles.length} Topwear, ${menLowFiles.length} Lowerwear).`
    );
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
