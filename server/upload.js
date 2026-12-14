const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');
const PRODUCT_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'products');
const QR_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'qr');
const PROOF_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'proofs');

for (const dir of [UPLOAD_ROOT, PRODUCT_UPLOAD_DIR, QR_UPLOAD_DIR, PROOF_UPLOAD_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function makeStorage(targetDir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.avif'].includes(ext)
        ? ext
        : '.jpg';
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
      cb(null, unique);
    },
  });
}

function imageFilter(_req, file, cb) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/avif'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPG, PNG, WEBP, SVG, AVIF) are allowed.'));
  }
}

const uploadProductImages = multer({
  storage: makeStorage(PRODUCT_UPLOAD_DIR),
  fileFilter: imageFilter,
  limits: { fileSize: 10 * 1024 * 1024, files: 120 },
});

const uploadQrImage = multer({
  storage: makeStorage(QR_UPLOAD_DIR),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

const uploadProofImage = multer({
  storage: makeStorage(PROOF_UPLOAD_DIR),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

module.exports = {
  UPLOAD_ROOT,
  PRODUCT_UPLOAD_DIR,
  QR_UPLOAD_DIR,
  PROOF_UPLOAD_DIR,
  uploadProductImages,
  uploadQrImage,
  uploadProofImage,
};

