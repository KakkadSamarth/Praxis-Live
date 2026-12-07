import { useEffect, useRef, useState } from 'react';

const EMPTY_STATS = {
  sessionCode: null,
  isActive: false,
  totalCount: 0,
  schemeCounts: {
    pmsgmb: 0,
    'ab-pmjay': 0,
    'pm-kisan': 0,
    'pmay-g': 0
  },
  areaCounts: { rural: 0, urban: 0 },
  occupationCounts: {},
  recentFeed: [],
  lastUpdatedAt: null
};

/**
 * Connects /screen to GET /api/stream (SSE) and automatically falls back
 * to polling GET /api/stats every 3 seconds if the SSE connection drops.
 */
export function usePollStream() {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [status, setStatus] = useState('connecting'); // 'live' | 'polling' | 'connecting'
  const [lastActivityAt, setLastActivityAt] = useState(0);
  const pollTimerRef = useRef(null);
  const fallbackDelayRef = useRef(null);

  useEffect(() => {
    let closed = false;
    let source = null;

    const stopPolling = () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      if (fallbackDelayRef.current) {
        clearTimeout(fallbackDelayRef.current);
        fallbackDelayRef.current = null;
      }
    };

    const fetchSnapshot = async () => {
      try {
        const res = await fetch('/api/stats');
        if (!res.ok) return;
        const data = await res.json();
        if (closed) return;
        setStats((prev) => {
          if (data.totalCount > prev.totalCount) {
            setLastActivityAt(Date.now());
          }
          return data;
        });
      } catch {
        // Keep trying on next 3s tick
      }
    };

    const startPolling = () => {
      if (pollTimerRef.current || closed) return;
      setStatus('polling');
      fetchSnapshot();
      pollTimerRef.current = setInterval(fetchSnapshot, 3000);
    };

    const connectSse = () => {
      if (typeof EventSource === 'undefined') {
        startPolling();
        return;
      }
      source = new EventSource('/api/stream');

      source.addEventListener('open', () => {
        if (closed) return;
        stopPolling();
        setStatus('live');
      });

      source.addEventListener('snapshot', (event) => {
        if (closed) return;
        stopPolling();
        setStatus('live');
        try {
          const data = JSON.parse(event.data);
          setStats(data);
        } catch {
          // Ignore malformed frame
        }
      });

      source.addEventListener('update', (event) => {
        if (closed) return;
        stopPolling();
        setStatus('live');
        try {
          const data = JSON.parse(event.data);
          setStats(data);
          setLastActivityAt(Date.now());
        } catch {
          // Ignore malformed frame
        }
      });

      source.onerror = () => {
        if (closed) return;
        if (!fallbackDelayRef.current && !pollTimerRef.current) {
          fallbackDelayRef.current = setTimeout(startPolling, 2000);
        }
      };
    };

    // Initial stats hydration so /screen displays immediately even before first SSE flush
    fetchSnapshot();
    connectSse();

    return () => {
      closed = true;
      stopPolling();
      source?.close();
    };
  }, []);

  return { stats, status, lastActivityAt };
}
