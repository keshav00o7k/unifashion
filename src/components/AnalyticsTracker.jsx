import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function getSessionId() {
  const key = 'wn_visitor_sid';
  let sid = localStorage.getItem(key);
  if (!sid) {
    sid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, sid);
  }
  return sid;
}

function sendEvent(payload) {
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/event', blob);
    } else {
      fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // ignore tracking errors
  }
}

export default function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    const path = `${location.pathname}${location.search}`;
    if (path.startsWith('/admin')) return;
    sendEvent({
      sessionId: getSessionId(),
      eventType: 'page_view',
      path,
      label: document.title,
    });
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClick = (e) => {
      const currentPath = `${window.location.pathname}${window.location.search}`;
      if (currentPath.startsWith('/admin')) return;
      const target = e.target?.closest('a, button');
      if (!target) return;
      const rawText = (target.getAttribute('aria-label') || target.innerText || '').trim().replace(/\s+/g, ' ');
      const href = target.getAttribute('href') || '';
      const label = rawText ? rawText.slice(0, 80) : href;
      if (!label) return;
      sendEvent({
        sessionId: getSessionId(),
        eventType: 'click',
        path: currentPath,
        label,
      });
    };
    document.addEventListener('click', handleClick, { passive: true });
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return null;
}

