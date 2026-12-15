const express = require('express');
const fs = require('fs');
const path = require('path');
const { UPLOAD_ROOT } = require('./upload');
const { seedDatabase } = require('./seed');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');
const analyticsRoutes = require('./routes/analytics');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static assets: uploaded images & public editorial assets
app.use('/uploads', express.static(UPLOAD_ROOT));
app.use('/images', express.static(path.join(__dirname, '..', 'public', 'images')));

// API Routes
app.use('/api', publicRoutes);
app.use('/api', analyticsRoutes);
app.use('/api/admin', adminRoutes);

// Error handler for multer / JSON errors
app.use((err, _req, res, _next) => {
  if (err) {
    return res.status(400).json({ error: err.message || 'Bad Request' });
  }
});

// Serve built React frontend in production
const DIST_DIR = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

async function start() {
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`WearNova server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

