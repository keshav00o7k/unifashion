const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { db } = require('./db');
const { hashPassword } = require('./auth');
const { PRODUCT_UPLOAD_DIR, QR_UPLOAD_DIR } = require('./upload');

const COLLECTIONS = [
  {
    gender: 'Women',
    category: 'Tops & Blouses',
    relPath: ['women', 'topwaer', 'top'],
    skuPrefix: 'WN-W-TOP',
    prices: [249, 299, 349],
    fabric: 'Mulberry Silk & Organic Cotton',
    names: [
      'Atelier Silk Draped Blouse',
      'Milanese Satin Cowl Top',
      'Ivory Poplin Tie-Neck Shirt',
      'Obsidian Ribbed Knit Top',
      'Sculpted Corset Peplum Top',
      'Sovereign Organza Sleeve Blouse',
      'Minimalist Square-Neck Top',
      'Vanguard Asymmetric Wrap Top',
      'Heritage Pleated Satin Camisole',
      'Luxe Ruched Jersey Top',
      'Monolith Halter Neck Blouse',
      'Studio Cropped Poplin Shirt',
      'Drape Chiffon Bell-Sleeve Top',
      'Modernist Twist-Front Top',
      'Alabaster Satin Bow Top',
      'Fluted Sleeve Studio Blouse',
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
      'Camel Draped Cowl Top',
      'Olive Linen Resort Blouse',
      'Midnight Velvet Keyhole Top',
      'Slate Pleated Poplin Top',
      'Noir Tailored Corset Blouse',
      'Crisp Ivory Mandarin Tunic',
      'Studio Twist-Back Satin Top',
      'Refined Smocked Peplum Blouse',
      'Monochrome Striped Atelier Shirt',
      'Soft-Touch Ribbed Tank Top',
      'Sheer Organza Layered Top',
      'Belted Studio Wrap Top',
      'Tailored Crepe Peplum Top',
      'Draped Asymmetric Satin Top',
      'Minimalist Halter Studio Top',
      'Luxe Jacquard Evening Blouse',
      'Heritage Embroidered Poplin Top',
      'Sovereign Square-Neck Knit Top',
    ],
  },
  {
    gender: 'Women',
    category: 'Shirts',
    relPath: ['women', 'topwaer', 'shirts'],
    skuPrefix: 'WN-W-SHT',
    prices: [399, 499],
    fabric: 'Crisp Egyptian Cotton & Mulberry Silk',
    names: [
      'Atelier Crisp Poplin Oversized Shirt',
      'Milanese Silk Button-Down Shirt',
      'Ivory Tie-Waist Studio Shirt',
      'Sovereign Striped Tailored Shirt',
      'Obsidian Satin Evening Shirt',
      'Minimalist Mandarin Collar Shirt',
      'Heritage Linen Resort Shirt',
      'Vanguard Cropped Boxy Shirt',
      'Alabaster Pleated Cuff Shirt',
      'Studio Relaxed Boyfriend Shirt',
      'Bespoke Embroidered Collar Shirt',
      'Camel Soft-Touch Twill Shirt',
      'Olive Utility Pocket Shirt',
      'Midnight Sheer Organza Shirt',
      'Noir Concealed-Placket Shirt',
      'Espresso Belted Poplin Shirt',
      'Drape Charmeuse Lounge Shirt',
      'Modernist Asymmetric Hem Shirt',
      'Luxe French-Cuff Dress Shirt',
      'Slate Double-Pocket Linen Shirt',
      'Classic Monochrome Atelier Shirt',
      'Sculpted Pintuck Studio Shirt',
      'Signature Pearl-Button Silk Shirt',
    ],
  },
  {
    gender: 'Women',
    category: 'Winterwear',
    relPath: ['women', 'topwaer', 'winter'],
    skuPrefix: 'WN-W-WIN',
    prices: [499, 599, 699],
    fabric: 'Merino Wool & Cashmere Blend',
    names: [
      'Cashmere-Blend Mock-Neck Sweater',
      'Noir Velvet Evening Pullover',
      'Pearl-Buttoned Knit Cardigan',
      'Textured Boucle Winter Top',
      'Atelier Ribbed Turtleneck Knit',
      'Milanese Cropped Wool Sweater',
      'Sovereign Cable-Knit Jumper',
      'Ivory Soft-Touch Winter Knit',
      'Obsidian Draped Wool Cardigan',
      'Heritage High-Neck Merino Top',
      'Vanguard Oversized Knit Pullover',
      'Studio Longline Duster Cardigan',
      'Classic Fine-Gauge Wool Sweater',
      'BespokeMohair-Blend Crewneck',
      'Alabaster Thermal Knit Top',
      'Espresso Ribbed Winter Pullover',
      'Midnight Quilted Studio Jacket',
      'Camel Tailored Fleece Top',
      'Olive Soft-Knit Winter Blouse',
      'Minimalist Wrap Winter Cardigan',
      'Sculpted Funnel-Neck Sweater',
      'Luxe Velvet-Trim Winter Top',
      'Modernist Asymmetric Wool Knit',
    ],
  },
  {
    gender: 'Women',
    category: 'Co-ord & Combos',
    relPath: ['women', 'topwaer', 'combos'],
    skuPrefix: 'WN-W-CMB',
    prices: [499, 599, 699],
    fabric: 'Tailored Linen & Satin Blend',
    names: [
      'Atelier Tailored Co-ord Set',
      'Milanese Satin Two-Piece Combo',
      'Ivory Linen Resort Co-ord',
      'Obsidian Ribbed Lounge Set',
      'Sovereign Vest & Trouser Combo',
      'Minimalist Poplin Two-Piece Set',
      'Heritage Knit Midi Co-ord',
      'Studio Crepe Jacket & Pant Set',
      'Vanguard Draped Evening Combo',
    ],
  },
  {
    gender: 'Women',
    category: 'Trousers & Lowers',
    relPath: ['women', 'topwaer', 'lowers'],
    skuPrefix: 'WN-W-LOW',
    prices: [499, 599],
    fabric: 'Fluid Crepe & Relaxed Cotton Blend',
    names: [
      'Atelier Wide-Leg Lounge Trouser',
      'Milanese Pleated Palazzo Pant',
      'Ivory Drawstring Linen Lower',
      'Obsidian Relaxed Track Trouser',
      'Sovereign Flared Ribbed Pant',
      'Minimalist High-Waist Crepe Pant',
      'Heritage Soft-Touch Jogger',
      'Vanguard Split-Hem Studio Pant',
      'Alabaster Tailored Culotte',
      'Studio Straight-Leg Lounge Pant',
      'Camel Belted Paperbag Trouser',
      'Olive Utility Cargo Lower',
      'Midnight Satin Evening Trouser',
      'Noir Sculpted Knit Flare Pant',
      'Espresso Relaxed Wide Trouser',
      'Slate Cropped Ankle Lounge Pant',
      'Bespoke Ribbed Lounge Lower',
      'Classic Tapered Studio Jogger',
      'Drape Fluid Jersey Pant',
      'Modernist Elastic-Waist Trouser',
      'Signature Soft Fleece Lower',
    ],
  },
  {
    gender: 'Women',
    category: 'Jeans & Bottoms',
    relPath: ['women', 'lowerwaer'],
    skuPrefix: 'WN-W-JNS',
    prices: [499, 599],
    fabric: 'Stretch Denim & Structured Twill',
    names: [
      'Tailored High-Waist Wide Jean',
      'Pleated Fluid Palazzo Trouser',
      'Structured Flare Studio Jean',
      'Minimalist Cigarette Ankle Pant',
      'Belted High-Rise Straight Jean',
      'Sovereign Wide-Leg Denim',
      'Obsidian Relaxed Fit Jean',
      'Heritage Double-Pleat Trouser',
      'Ivory Straight-Cut Chino',
      'Vanguard Cargo Tailored Jean',
      'Classic High-Rise Bootcut Jean',
      'Studio Tapered Formal Trouser',
    ],
  },
  {
    gender: 'Men',
    category: 'Shirts',
    relPath: ['mens', 'topwear', 'shirts'],
    skuPrefix: 'WN-M-SHT',
    prices: [399, 499],
    fabric: '100% Egyptian Cotton & Linen',
    names: [
      'Atelier Crisp Poplin Dress Shirt',
      'Milanese Mandarin Collar Shirt',
      'Heritage Oxford Button-Down Shirt',
      'Sovereign Linen Resort Camp Shirt',
      'Obsidian Structured Twill Overshirt',
      'Minimalist Cuban-Collar Shirt',
      'Noir Brushed Flannel Shirt',
      'Drape Silk-Blend Evening Shirt',
      'Vanguard Striped Atelier Shirt',
      'Studio Relaxed Linen Shirt',
      'Classic Chambray Tailored Shirt',
      'Bespoke Textured Jacquard Shirt',
      'Ivory Pleated Tuxedo Shirt',
      'Espresso Corduroy Overshirt',
      'Olive Utility Pocket Shirt',
      'Midnight Satin-Finish Dress Shirt',
      'Slate Double-Pocket Twill Shirt',
      'Camel Soft-Touch Poplin Shirt',
      'Modernist Concealed-Placket Shirt',
      'Refined Herringbone Dress Shirt',
      'Alabaster Grandad-Collar Shirt',
      'Tailored Slim-Fit Oxford Shirt',
      'Monochrome Checkered Studio Shirt',
      'Sculpted Heavyweight Denim Shirt',
      'Signature Embroidered Cuff Shirt',
    ],
  },
  {
    gender: 'Men',
    category: 'Hoodies',
    relPath: ['mens', 'topwear', 'hoodies'],
    skuPrefix: 'WN-M-HOD',
    prices: [499, 599, 699],
    fabric: '380GSM Heavyweight French Terry',
    names: [
      'Atelier Heavyweight Boxy Hoodie',
      'Obsidian Drop-Shoulder Hoodie',
      'Milanese Minimalist Fleece Hoodie',
      'Sovereign Zip-Up Studio Hoodie',
      'Heritage Washed Cotton Hoodie',
      'Vanguard Oversized Street Hoodie',
      'Noir Structured Pullover Hoodie',
      'Studio Graphic Atelier Hoodie',
      'Classic Kangaroo-Pocket Hoodie',
      'Bespoke Ribbed-Cuff Hoodie',
      'Alabaster Heavy Terry Hoodie',
      'Espresso Relaxed Fit Hoodie',
      'Olive Utility Fleece Hoodie',
      'Midnight Brushed Cotton Hoodie',
    ],
  },
  {
    gender: 'Men',
    category: 'Sweatshirts',
    relPath: ['mens', 'topwear', 'sweatshirts'],
    skuPrefix: 'WN-M-SWT',
    prices: [499, 599, 699],
    fabric: '320GSM Loopback Organic Cotton',
    names: [
      'Atelier Crewneck Sweatshirt',
      'Minimalist Ribbed Quarter-Zip',
      'Sovereign Waffle-Knit Sweatshirt',
      'Obsidian Mock-Neck Sweatshirt',
      'Heritage Raglan Sleeve Sweatshirt',
      'Vanguard Drop-Shoulder Crew',
      'Studio Heavyweight Fleece Pullover',
      'Classic Pima Cotton Sweatshirt',
      'Milanese Textured Knit Sweatshirt',
      'Noir Brushed Terry Sweatshirt',
      'Camel Relaxed Studio Sweatshirt',
      'Slate Structured Collar Sweatshirt',
    ],
  },
  {
    gender: 'Men',
    category: 'Jeans & Bottoms',
    relPath: ['mens', 'lowerwear'],
    skuPrefix: 'WN-M-JNS',
    prices: [499, 599],
    fabric: 'Selvedge Denim & Stretch Twill',
    names: [
      'Obsidian Selvedge Straight Jean',
      'Tailored Pleated Chino Trouser',
      'Structured Tapered Studio Jean',
      'Classic Washed Indigo Denim',
      'Vanguard Structured Cargo Jean',
      'Minimalist Wide-Leg Trouser',
      'Heritage Double-Pleat Slack',
      'Sovereign Relaxed Fit Denim',
      'Studio Cropped Ankle Chino',
      'Bespoke Stretch Tapered Jean',
    ],
  },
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

  // 3. Seed Men & Women category collections ONLY if DB has 0 products
  const prodCount = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  if (prodCount > 0) {
    console.log(`Database already has ${prodCount} products. Skipping product seed.`);
    return;
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (sku, name, gender, category, price, original_price, description, fabric, color, featured, active)
    VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, 1)
  `);
  const insertImage = db.prepare(`
    INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
    VALUES (?, ?, 1, 0)
  `);
  const insertSize = db.prepare(`
    INSERT INTO product_sizes (product_id, size, stock)
    VALUES (?, ?, ?)
  `);

  const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
  let totalSeeded = 0;

  db.exec('BEGIN');
  try {
    for (const col of COLLECTIONS) {
      const dir = path.join(PRODUCT_UPLOAD_DIR, ...col.relPath);
      if (!fs.existsSync(dir)) continue;
      const files = fs
        .readdirSync(dir)
        .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
        .sort();

      files.forEach((file, idx) => {
        const name = col.names[idx % col.names.length];
        const sku = `${col.skuPrefix}-${String(idx + 1).padStart(3, '0')}`;
        const price = col.prices[idx % col.prices.length];
        const color = COLORS[idx % COLORS.length];
        const featured = idx < 3 ? 1 : 0;
        const description = `${name} from WearNova's ${col.gender}'s ${col.category} collection. Crafted in ${col.fabric.toLowerCase()} for refined everyday comfort and enduring structure.`;

        const res = insertProduct.run(
          sku,
          name,
          col.gender,
          col.category,
          price,
          description,
          col.fabric,
          color,
          featured
        );
        const productId = Number(res.lastInsertRowid);
        const urlPath = `/uploads/products/${col.relPath.join('/')}/${file}`;
        insertImage.run(productId, urlPath);
        sizes.forEach((s, sIdx) => insertSize.run(productId, s, 10 + ((idx + sIdx) % 10)));
        totalSeeded++;
      });
    }

    db.exec('COMMIT');
    console.log(`Seeded ${totalSeeded} products across Men & Women categories.`);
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
