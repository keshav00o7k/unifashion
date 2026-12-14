const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { db } = require('./db');
const { hashPassword } = require('./auth');
const { PRODUCT_UPLOAD_DIR, QR_UPLOAD_DIR } = require('./upload');

const MEN_CATEGORIES = [
  'Outerwear & Coats',
  'Tailored Shirts',
  'Essential Tees',
  'Trousers & Chinos',
  'Knitwear & Sweaters',
  'Denim',
];

const WOMEN_CATEGORIES = [
  'Dresses & Silhouettes',
  'Blazers & Outerwear',
  'Silk & Satin Tops',
  'Tailored Trousers',
  'Knitwear & Cardigans',
  'Co-ord Sets',
];

const ADJECTIVES = [
  'Atelier',
  'Sovereign',
  'Milanese',
  'Noir',
  'Cashmere-Blend',
  'Structured',
  'Minimalist',
  'Heritage',
  'Luxe',
  'Monolith',
  'Vanguard',
  'Signature',
  'Drape',
  'Textured',
  'Classic',
  'Modernist',
  'Bespoke',
  'Studio',
];

const MEN_NOUNS = {
  'Outerwear & Coats': ['Wool Overcoat', 'Trench Coat', 'Suede Bomber', 'Double-Breasted Blazer', 'Field Jacket', 'Merino Topcoat', 'Cropped Harrington', 'Cashmere Peacoat', 'Linen Chore Coat'],
  'Tailored Shirts': ['Oxford Dress Shirt', 'Poplin Mandarin Shirt', 'Silk-Blend Camp Shirt', 'Twill Overshirt', 'Pleated Evening Shirt', 'Linen Resort Shirt', 'Brushed Flannel Shirt', 'Striped Atelier Shirt', 'Crisp Poplin Shirt'],
  'Essential Tees': ['Heavyweight Crew Tee', 'Supima Mock-Neck Tee', 'Relaxed Drop Tee', 'Ribbed Henley Tee', 'Mercerized Polo', 'Longline Studio Tee', 'Pima Cotton Tee', 'Boxy Pocket Tee', 'Seamless Knit Tee'],
  'Trousers & Chinos': ['Pleated Wool Trouser', 'Tapered Chino', 'Wide-Leg Tailored Pant', 'Drawstring Linen Trouser', 'Cropped Ankle Trouser', 'Flannel Suit Trouser', 'Structured Cargo Pant', 'Double-Pleat Slack', 'Twill Studio Pant'],
  'Knitwear & Sweaters': ['Merino Turtleneck', 'Cable-Knit Crewneck', 'Cashmere Cardigan', 'Ribbed Quarter-Zip', 'Waffle-Knit Pullover', 'Mock-Neck Sweater', 'Fine-Gauge Knit Polo', 'Alpaca Blend Jumper', 'Textured Vest Knit'],
  'Denim': ['Selvedge Straight Jean', 'Relaxed Indigo Denim', 'Washed Charcoal Jean', 'Raw Japanese Denim', 'Tapered Noir Jean', 'Ecru Carpenter Jean', 'Vintage Wash Denim', 'Tailored Dark Jean', 'Slim Studio Jean'],
};

const WOMEN_NOUNS = {
  'Dresses & Silhouettes': ['Bias-Cut Silk Dress', 'Draped Midi Dress', 'Sculpted Column Gown', 'Pleated Shirt Dress', 'Satin Slip Dress', 'Belted Wrap Dress', 'Ribbed Knit Midi', 'Asymmetric Evening Dress', 'Linen Maxi Dress'],
  'Blazers & Outerwear': ['Oversized Wool Blazer', 'Belted Trench Coat', 'Cropped Tweed Jacket', 'Double-Breasted Coat', 'Satin Lapel Tuxedo Blazer', 'Cashmere Wrap Coat', 'Structured Cape Coat', 'Relaxed Linen Blazer', 'Shearling Collar Coat'],
  'Silk & Satin Tops': ['Charmeuse Cowl Blouse', 'Tie-Neck Silk Shirt', 'Draped Satin Camisole', 'Poplin Puff-Sleeve Top', 'Asymmetric Knit Top', 'Organza Layer Blouse', 'Ribbed Bodysuit', 'Mandarin Silk Tunic', 'Sculpted Bustier Top'],
  'Tailored Trousers': ['High-Waist Wide Trouser', 'Pleated Palazzo Pant', 'Cigarette Ankle Trouser', 'Belted Paperbag Pant', 'Fluid Crepe Trouser', 'Satin Evening Pant', 'Tailored Culotte', 'Structured Flare Pant', 'Linen Wide-Leg Pant'],
  'Knitwear & Cardigans': ['Cashmere Wrap Cardigan', 'Mohair Cropped Sweater', 'Ribbed Turtleneck Knit', 'Off-Shoulder Merino Top', 'Pointelle Knit Pullover', 'Longline Duster Cardigan', 'Cable-Knit Bolero', 'Fine Silk-Knit Tee', 'Buttoned Studio Cardigan'],
  'Co-ord Sets': ['Linen Blazer & Trouser Set', 'Ribbed Lounge Co-ord', 'Satin Skirt & Top Set', 'Tailored Vest & Pant Set', 'Knit Midi Co-ord', 'Poplin Resort Set', 'Cropped Jacket & Skirt Set', 'Crepe Studio Co-ord', 'Silk Evening Set'],
};

const PALETTES = [
  { name: 'Obsidian', bg: '#161618', accent: '#C8A97E', fg: '#F4F1EA' },
  { name: 'Alabaster', bg: '#EFECE6', accent: '#23201E', fg: '#1A1A1A' },
  { name: 'Camel', bg: '#C6A67D', accent: '#1F1B18', fg: '#FAF7F2' },
  { name: 'Slate', bg: '#374151', accent: '#E5D3B3', fg: '#F9FAFB' },
  { name: 'Espresso', bg: '#3B2B23', accent: '#D9C3A3', fg: '#FAF6F0' },
  { name: 'Olive', bg: '#4A5240', accent: '#E8E0D0', fg: '#F7F5F0' },
  { name: 'Ivory', bg: '#E6DFD3', accent: '#5A4634', fg: '#1C1917' },
  { name: 'Midnight', bg: '#1B2436', accent: '#D4B483', fg: '#F3F4F6' },
];

const FABRICS = [
  '100% Italian Merino Wool',
  'Mulberry Grade-6A Silk',
  'Heavyweight 280GSM Organic Cotton',
  'Japanese Selvedge Twill',
  'Cashmere & Virgin Wool Blend',
  'Belgian Flax Linen',
  'Tencel Lyocell & Cotton',
  'Structured Double-Weave Crepe',
];

function createProductSvg(title, category, gender, palette, variantIndex) {
  const isAlt = variantIndex === 1;
  const bg = isAlt ? palette.accent : palette.bg;
  const fg = isAlt ? palette.bg : palette.fg;
  const stroke = isAlt ? palette.bg : palette.accent;
  const silhouette =
    gender === 'Women'
      ? `<path d="M240,150 L290,130 L340,150 L360,260 L330,265 L320,210 L335,510 L245,510 L260,210 L250,265 L220,260 Z" fill="none" stroke="${stroke}" stroke-width="2.5"/>`
      : `<path d="M225,155 L290,130 L355,155 L380,275 L345,285 L335,215 L335,495 L245,495 L245,215 L235,285 L200,275 Z" fill="none" stroke="${stroke}" stroke-width="2.5"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 720" width="580" height="720">
  <rect width="580" height="720" fill="${bg}"/>
  <rect x="24" y="24" width="532" height="672" fill="none" stroke="${stroke}" stroke-opacity="0.32" stroke-width="1"/>
  <text x="48" y="68" font-family="Georgia, serif" font-size="16" letter-spacing="4" fill="${fg}" fill-opacity="0.75">WEARNOVA ATELIER</text>
  <text x="532" y="68" text-anchor="end" font-family="sans-serif" font-size="12" letter-spacing="2" fill="${fg}" fill-opacity="0.6">${gender.toUpperCase()} · ${isAlt ? 'DETAIL' : 'LOOK'}</text>
  ${silhouette}
  <circle cx="290" cy="310" r="95" fill="${stroke}" fill-opacity="0.06"/>
  <text x="48" y="615" font-family="Georgia, serif" font-size="22" fill="${fg}">${title.replace(/&/g, '&amp;')}</text>
  <text x="48" y="646" font-family="sans-serif" font-size="13" letter-spacing="2" fill="${fg}" fill-opacity="0.65">${category.toUpperCase()} · ${palette.name.toUpperCase()}</text>
  <text x="532" y="646" text-anchor="end" font-family="sans-serif" font-size="12" letter-spacing="1.5" fill="${stroke}">S · M · L · XL · XXL</text>
</svg>`;
}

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

  // 3. Seed 108 Products (54 Men + 54 Women) if < 100 exist
  const prodCount = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  if (prodCount >= 100) {
    console.log(`Database already has ${prodCount} products. Skipping product seed.`);
    return;
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (sku, name, gender, category, price, original_price, description, fabric, color, featured, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const insertImage = db.prepare(`
    INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
    VALUES (?, ?, ?, ?)
  `);
  const insertSize = db.prepare(`
    INSERT INTO product_sizes (product_id, size, stock)
    VALUES (?, ?, ?)
  `);

  const customProductFiles = fs
    .readdirSync(PRODUCT_UPLOAD_DIR)
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
    .sort();

  let index = 0;
  const buildForGender = (gender, categories, nounsMap) => {
    for (const category of categories) {
      const nouns = nounsMap[category];
      for (let i = 0; i < nouns.length; i++) {
        index++;
        const adj = ADJECTIVES[(index + i) % ADJECTIVES.length];
        const noun = nouns[i];
        const name = `${adj} ${noun}`;
        const palette = PALETTES[index % PALETTES.length];
        const fabric = FABRICS[index % FABRICS.length];
        const sku = `WN-${gender === 'Men' ? 'M' : 'W'}-${String(index).padStart(4, '0')}`;
        const basePrice = 1799 + ((index * 350) % 6200);
        const price = Math.round(basePrice / 100) * 100 - 1; // e.g., 2499, 3899
        const originalPrice = index % 3 === 0 ? price + 900 : null;
        const featured = index <= 12 || (index >= 55 && index <= 66) ? 1 : 0;
        const description = `Crafted in ${fabric.toLowerCase()}, the ${name} exemplifies WearNova's contemporary ${gender.toLowerCase()}'s ${category.toLowerCase()} line. Designed for an effortless tailored drape with reinforced seams and breathable all-season comfort.`;

        const res = insertProduct.run(
          sku,
          name,
          gender,
          category,
          price,
          originalPrice,
          description,
          fabric,
          palette.name,
          featured
        );
        const productId = Number(res.lastInsertRowid);

        if (customProductFiles.length > 0) {
          const primaryFile = customProductFiles[(index - 1) % customProductFiles.length];
          const secondaryFile = customProductFiles[index % customProductFiles.length];
          insertImage.run(productId, `/uploads/products/${primaryFile}`, 1, 0);
          if (secondaryFile !== primaryFile) {
            insertImage.run(productId, `/uploads/products/${secondaryFile}`, 0, 1);
          }
        } else {
          // Generate 2 crisp editorial SVG product images per product
          for (let v = 0; v < 2; v++) {
            const filename = `${sku.toLowerCase()}-${v + 1}.svg`;
            const filePath = path.join(PRODUCT_UPLOAD_DIR, filename);
            if (!fs.existsSync(filePath)) {
              fs.writeFileSync(
                filePath,
                createProductSvg(name, category, gender, palette, v),
                'utf8'
              );
            }
            insertImage.run(productId, `/uploads/products/${filename}`, v === 0 ? 1 : 0, v);
          }
        }

        // Seed stock for S, M, L, XL, XXL
        const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
        for (let sIdx = 0; sIdx < sizes.length; sIdx++) {
          const stock = 8 + ((index + sIdx * 3) % 18);
          insertSize.run(productId, sizes[sIdx], stock);
        }
      }
    }
  };

  db.exec('BEGIN');
  try {
    buildForGender('Men', MEN_CATEGORIES, MEN_NOUNS);
    buildForGender('Women', WOMEN_CATEGORIES, WOMEN_NOUNS);
    db.exec('COMMIT');
    console.log(`Seeded ${index} products (54 Men, 54 Women) with multi-images and S-XXL stock.`);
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

