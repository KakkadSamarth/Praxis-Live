import { useEffect, useMemo, useRef, useState } from 'react';
import { OCCUPATIONS_BY_ID } from '../shared/questions.js';
import { SCHEMES } from '../shared/schemes.js';
import { usePollStream } from '../hooks/usePollStream.js';
import ConfettiBurst from '../components/ConfettiBurst.jsx';
import QrCorner from '../components/QrCorner.jsx';
import RollingCounter from '../components/RollingCounter.jsx';
import SchemeIcon from '../components/SchemeIcon.jsx';

const IDLE_MS = 20_000;

function LiveSchemeBar({ scheme, count, totalCount }) {
  const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
  const prevCountRef = useRef(count);
  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    if (count > prevCountRef.current) {
      setPulsing(true);
      const t = setTimeout(() => setPulsing(false), 650);
      prevCountRef.current = count;
      return () => clearTimeout(t);
    }
    prevCountRef.current = count;
    return undefined;
  }, [count]);

  return (
    <div
      className={`screen-bar-row${pulsing ? ' is-pulsing' : ''}`}
      style={{ '--bar-color': scheme.colorNeon }}
    >
      <div className="screen-bar-label-row">
        <span className="screen-bar-name-wrap">
          <span className="screen-bar-icon" style={{ color: scheme.colorNeon }}>
            <SchemeIcon schemeId={scheme.id} size={34} />
          </span>
          <span className="screen-bar-name">{scheme.shortName}</span>
        </span>
        <span className="screen-bar-pct tabular-nums">{pct}%</span>
      </div>
      <div className="screen-bar-track" aria-hidden="true">
        <div
          className="screen-bar-fill"
          style={{
            transform: `scaleX(${Math.max(0.01, pct / 100)})`,
            opacity: pct === 0 ? 0.25 : 1
          }}
        />
      </div>
    </div>
  );
}

export default function ProjectorScreen() {
  const { stats, status, lastActivityAt } = usePollStream();
  const [now, setNow] = useState(() => Date.now());
  const [attractPaused, setAttractPaused] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  // Track idle time for 20-second attract mode trigger
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(tick);
  }, []);

  const isIdle = useMemo(() => {
    if (attractPaused) return false;
    if (!stats.isActive) return false;
    if (stats.totalCount === 0) return true;
    return lastActivityAt > 0 && now - lastActivityAt >= IDLE_MS;
  }, [attractPaused, stats.isActive, stats.totalCount, lastActivityAt, now]);

  // Cycle spotlight across the 4 schemes every 5s during Attract Mode
  useEffect(() => {
    if (!isIdle) return undefined;
    const cycle = setInterval(() => {
      setSpotlightIdx((i) => (i + 1) % SCHEMES.length);
    }, 5000);
    return () => clearInterval(cycle);
  }, [isIdle]);

  const rural = stats.areaCounts?.rural || 0;
  const urban = stats.areaCounts?.urban || 0;
  const areaTotal = rural + urban;
  const ruralPct = areaTotal > 0 ? Math.round((rural / areaTotal) * 100) : 50;
  const urbanPct = areaTotal > 0 ? 100 - ruralPct : 50;

  const topOccupations = useMemo(() => {
    const entries = Object.entries(stats.occupationCounts || {})
      .filter(([, cnt]) => cnt > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    return entries.map(([id, cnt]) => ({
      id,
      label: OCCUPATIONS_BY_ID[id]?.label || id,
      emoji: OCCUPATIONS_BY_ID[id]?.emoji || '✨',
      pct: stats.totalCount > 0 ? Math.round((cnt / stats.totalCount) * 100) : 0
    }));
  }, [stats.occupationCounts, stats.totalCount]);

  const spotlightScheme = SCHEMES[spotlightIdx];

  return (
    <div className="screen-root">
      <div className="screen-bg-gradient" aria-hidden="true" />
      <ConfettiBurst totalCount={stats.totalCount} sessionCode={stats.sessionCode} />

      <header className="screen-header">
        <div className="screen-brand">
          <span className="screen-brand-title">Subsidy360 Live @ Praxis</span>
          <span className={`screen-status-pill status-${status}`}>
            <span className="status-dot" aria-hidden="true" />
            {status === 'live' ? 'LIVE' : status === 'polling' ? 'SYNCING' : 'CONNECTING'}
          </span>
        </div>

        <div className="screen-header-right">
          {stats.sessionCode && (
            <span className="screen-session-chip">
              Session: <strong className="tabular-nums">{stats.sessionCode}</strong>
              {!stats.isActive ? ' (Paused)' : ''}
            </span>
          )}
          <button
            type="button"
            className="screen-motion-btn"
            onClick={() => setAttractPaused((p) => !p)}
          >
            {attractPaused ? 'Resume Spotlight' : 'Pause Spotlight'}
          </button>
        </div>
      </header>

      <main className="screen-grid">
        <section className="screen-left" aria-label="Live scheme eligibility percentages">
          <div className="screen-counter-block">
            <div className="screen-counter-number">
              <RollingCounter value={stats.totalCount} />
            </div>
            <p className="screen-counter-label">
              {stats.totalCount === 1 ? 'person has answered' : 'people have answered'}
            </p>
          </div>

          <h1 className="screen-section-heading">Room Eligibility Snapshot</h1>

          <div className="screen-bars-list">
            {SCHEMES.map((scheme) => (
              <LiveSchemeBar
                key={scheme.id}
                scheme={scheme}
                count={stats.schemeCounts?.[scheme.id] || 0}
                totalCount={stats.totalCount}
              />
            ))}
          </div>
        </section>

        <section className="screen-right" aria-label="Live activity feed and room breakdown">
          <div className="screen-panel">
            <h2 className="screen-panel-title">Live from the Hall</h2>
            <ul className="screen-feed-list">
              {(stats.recentFeed || []).slice(0, 5).map((item) => (
                <li key={item.id} className="screen-feed-item">
                  <span className="screen-feed-emoji" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="screen-feed-text">{item.text}</span>
                </li>
              ))}
              {(!stats.recentFeed || stats.recentFeed.length === 0) && (
                <li className="screen-feed-empty">
                  Scan the QR code to be the first to answer!
                </li>
              )}
            </ul>
          </div>

          <div className="screen-panel">
            <h2 className="screen-panel-title">Room Breakdown</h2>
            <div className="split-labels tabular-nums">
              <span>Rural {areaTotal > 0 ? `${ruralPct}%` : '—'}</span>
              <span>Urban {areaTotal > 0 ? `${urbanPct}%` : '—'}</span>
            </div>
            <div className="split-track" aria-hidden="true">
              <div
                className="split-fill-rural"
                style={{ transform: `scaleX(${ruralPct / 100})` }}
              />
            </div>

            {topOccupations.length > 0 && (
              <div className="occ-chips">
                {topOccupations.map((occ) => (
                  <span key={occ.id} className="occ-chip tabular-nums">
                    <span aria-hidden="true">{occ.emoji}</span> {occ.label} {occ.pct}%
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {isIdle && (
        <aside
          className="attract-spotlight"
          style={{ '--spot-color': spotlightScheme.colorNeon }}
          aria-label="Scheme spotlight"
        >
          <div className="attract-icon" style={{ color: spotlightScheme.colorNeon }}>
            <SchemeIcon schemeId={spotlightScheme.id} animate size={64} />
          </div>
          <div className="attract-copy">
            <p className="attract-kicker">Scan to join! • Featured Scheme</p>
            <h2 className="attract-title">{spotlightScheme.name}</h2>
            <p className="attract-benefit">{spotlightScheme.amountLabel}</p>
          </div>
        </aside>
      )}

      <QrCorner />
    </div>
  );
}
