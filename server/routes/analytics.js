const express = require('express');
const { db } = require('../db');
const { requireAdmin } = require('../auth');

const router = express.Router();

// Public fire-and-forget event logger
router.post('/analytics/event', (req, res) => {
  try {
    const { sessionId, eventType, path, label } = req.body || {};
    if (!sessionId || !eventType || !path) {
      return res.status(204).end();
    }
    const cleanPath = String(path).slice(0, 200);
    if (cleanPath.startsWith('/admin')) {
      return res.status(204).end();
    }
    db.prepare(
      'INSERT INTO analytics_events (session_id, event_type, path, label) VALUES (?, ?, ?, ?)'
    ).run(
      String(sessionId).slice(0, 64),
      String(eventType).slice(0, 48),
      cleanPath,
      label ? String(label).slice(0, 160) : null
    );
  } catch {
    // never block storefront
  }
  res.status(204).end();
});

// Admin-only analytics summary
router.get('/admin/analytics', requireAdmin, (_req, res) => {
  const uniqueVisitorsAll = db
    .prepare('SELECT COUNT(DISTINCT session_id) as c FROM analytics_events')
    .get().c;
  const uniqueVisitorsToday = db
    .prepare("SELECT COUNT(DISTINCT session_id) as c FROM analytics_events WHERE date(created_at) = date('now')")
    .get().c;
  const pageViewsAll = db
    .prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_type = 'page_view'")
    .get().c;
  const pageViewsToday = db
    .prepare(
      "SELECT COUNT(*) as c FROM analytics_events WHERE event_type = 'page_view' AND date(created_at) = date('now')"
    )
    .get().c;
  const totalClicks = db
    .prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_type = 'click'")
    .get().c;

  const topPages = db
    .prepare(
      `SELECT path, COUNT(*) as views, COUNT(DISTINCT session_id) as visitors
       FROM analytics_events
       WHERE event_type = 'page_view'
       GROUP BY path
       ORDER BY views DESC
       LIMIT 12`
    )
    .all();

  const topClicks = db
    .prepare(
      `SELECT COALESCE(label, path) as target, path, COUNT(*) as clicks
       FROM analytics_events
       WHERE event_type = 'click'
       GROUP BY target, path
       ORDER BY clicks DESC
       LIMIT 15`
    )
    .all();

  const funnel = {
    visitors: uniqueVisitorsAll,
    productViews: db
      .prepare("SELECT COUNT(DISTINCT session_id) as c FROM analytics_events WHERE event_type = 'page_view' AND path LIKE '/product/%'")
      .get().c,
    addToCartClicks: db
      .prepare("SELECT COUNT(DISTINCT session_id) as c FROM analytics_events WHERE event_type = 'click' AND lower(label) LIKE '%add to shopping bag%'")
      .get().c,
    checkoutVisits: db
      .prepare("SELECT COUNT(DISTINCT session_id) as c FROM analytics_events WHERE event_type = 'page_view' AND path = '/checkout'")
      .get().c,
    ordersSubmitted: db.prepare('SELECT COUNT(*) as c FROM orders').get().c,
  };

  const recentEvents = db
    .prepare(
      'SELECT id, session_id, event_type, path, label, created_at FROM analytics_events ORDER BY id DESC LIMIT 25'
    )
    .all();

  res.json({
    summary: {
      uniqueVisitorsToday,
      uniqueVisitorsAll,
      pageViewsToday,
      pageViewsAll,
      totalClicks,
    },
    topPages,
    topClicks,
    funnel,
    recentEvents,
  });
});

module.exports = router;

