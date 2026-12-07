import { useEffect, useMemo, useRef, useState } from 'react';
import { DISCLAIMER_TEXT, MAIN_SITE_URL, SCHEMES_BY_ID } from '../shared/schemes.js';
import { useInView } from '../hooks/useInView.js';
import SchemeIcon from './SchemeIcon.jsx';

const INR_FORMATTER = new Intl.NumberFormat('en-IN');

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function SchemeStorySection({ result, index, onBecomeVisible }) {
  const scheme = SCHEMES_BY_ID[result.schemeId];
  const [sectionRef, isVisible] = useInView({ threshold: 0.35, triggerOnce: false });
  const [hasEntered, setHasEntered] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setHasEntered(true);
      onBecomeVisible(result.schemeId, true);
    } else {
      onBecomeVisible(result.schemeId, false);
    }
  }, [isVisible, result.schemeId, onBecomeVisible]);

  const statusClass =
    result.status === 'may_qualify'
      ? 'status-pill--qualify'
      : result.status === 'check_portal'
        ? 'status-pill--check'
        : 'status-pill--no';

  return (
    <section
      ref={sectionRef}
      className={`story-section${hasEntered ? ' is-revealed' : ''}${isVisible ? ' is-active' : ''}`}
      style={{
        '--scheme-neon': scheme.colorNeon,
        '--scheme-text': scheme.colorText,
        '--scheme-wash': scheme.colorWash
      }}
      aria-labelledby={`scheme-heading-${scheme.id}`}
    >
      <div className="story-wash" aria-hidden="true" />
      <div className="story-card">
        <div className="story-card-top">
          <span className="story-step-tag">Scheme {index + 1} of 4</span>
          <span className={`status-pill ${statusClass}`}>{result.statusLabel}</span>
        </div>

        <div className="story-icon-wrap" style={{ color: scheme.colorText }}>
          <SchemeIcon schemeId={scheme.id} animate={hasEntered} size={56} />
        </div>

        <h2 id={`scheme-heading-${scheme.id}`} className="story-scheme-title">
          {scheme.name}
        </h2>
        <p className="story-amount-line" style={{ color: scheme.colorText }}>
          {scheme.amountLabel}
        </p>
        <p className="story-benefit">{scheme.benefitPlain}</p>

        <button
          type="button"
          className="story-flip-btn"
          aria-expanded={expanded}
          aria-controls={`why-panel-${scheme.id}`}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span>{expanded ? 'Hide details' : 'Why this result & official link'}</span>
          <span className="story-flip-chevron" aria-hidden="true">
            {expanded ? '▲' : '▼'}
          </span>
        </button>

        <div
          id={`why-panel-${scheme.id}`}
          className={`story-why-panel${expanded ? ' is-open' : ''}`}
          hidden={!expanded}
        >
          <p className="story-why-label">Why:</p>
          <p className="story-why-text">{result.reason}</p>
          <a
            className="story-portal-link"
            href={scheme.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Official portal ({new URL(scheme.sourceUrl).hostname}) →
          </a>
        </div>
      </div>

      {index < 3 && (
        <p className="story-scroll-hint" aria-hidden="true">
          Scroll for next scheme ↓
        </p>
      )}
    </section>
  );
}

export default function PhoneResultStory({ results, totalCount, sessionCode }) {
  const reducedMotion = usePrefersReducedMotion();
  const [seenQualifying, setSeenQualifying] = useState(() => new Set());
  const [displayTotal, setDisplayTotal] = useState(0);
  const [liveTotalCount, setLiveTotalCount] = useState(totalCount || 1);
  const progressBarRef = useRef(null);
  const animFrameRef = useRef(null);

  const qualifyingMap = useMemo(() => {
    const map = new Map();
    for (const r of results) {
      if (r.status === 'may_qualify') {
        map.set(r.schemeId, SCHEMES_BY_ID[r.schemeId]?.headlineAmountInr || 0);
      }
    }
    return map;
  }, [results]);

  const fullQualifyingSum = useMemo(() => {
    let total = 0;
    for (const amt of qualifyingMap.values()) total += amt;
    return total;
  }, [qualifyingMap]);

  const targetTotal = useMemo(() => {
    if (reducedMotion) return fullQualifyingSum;
    let sum = 0;
    for (const id of seenQualifying) {
      sum += qualifyingMap.get(id) || 0;
    }
    return sum;
  }, [reducedMotion, fullQualifyingSum, seenQualifying, qualifyingMap]);

  // Smoothly animate running INR total as qualifying scheme cards scroll into view
  useEffect(() => {
    if (reducedMotion) {
      setDisplayTotal(targetTotal);
      return undefined;
    }

    const startVal = displayTotal;
    const diff = targetTotal - startVal;
    if (diff === 0) return undefined;

    const startTime = performance.now();
    const duration = 500;

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayTotal(Math.round(startVal + diff * eased));
      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [targetTotal, reducedMotion]);

  // Scroll progress bar fallback for browsers without CSS scroll-driven animation-timeline
  useEffect(() => {
    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline', 'scroll()');
    if (supportsScrollTimeline || reducedMotion) return undefined;

    let ticking = false;
    const updateBar = () => {
      ticking = false;
      if (!progressBarRef.current) return;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      progressBarRef.current.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateBar);
      }
    };

    updateBar();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [reducedMotion]);

  // Refresh room participant count once when story mounts
  useEffect(() => {
    if (!sessionCode) return;
    fetch(`/api/stats?session=${encodeURIComponent(sessionCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.totalCount === 'number' && data.totalCount > 0) {
          setLiveTotalCount(data.totalCount);
        }
      })
      .catch(() => {});
  }, [sessionCode]);

  const handleBecomeVisible = useMemo(
    () => (schemeId, isVisible) => {
      if (!isVisible) return;
      setSeenQualifying((prev) => {
        if (prev.has(schemeId) || !qualifyingMap.has(schemeId)) return prev;
        const next = new Set(prev);
        next.add(schemeId);
        return next;
      });
    },
    [qualifyingMap]
  );

  return (
    <main className="story-page">
      <div className="story-sticky-header">
        <div
          ref={progressBarRef}
          className="story-scroll-progress"
          aria-hidden="true"
        />
        <div className="story-header-inner">
          <div className="story-header-kicker">One Family, Four Schemes</div>
          <div className="story-total-row">
            <span className="story-total-label">Potential support:</span>
            <span className="story-total-amount tabular-nums">
              ₹{INR_FORMATTER.format(displayTotal)}
            </span>
          </div>
          <p className="story-total-note">
            {fullQualifyingSum > 0
              ? 'Includes yearly cover/support & one-time grants for schemes marked "You may qualify"'
              : 'Scroll below to check details and official portals for all 4 schemes'}
          </p>
        </div>
      </div>

      <h1 className="visually-hidden">Your Family and These 4 Schemes</h1>

      {results.map((result, idx) => (
        <SchemeStorySection
          key={result.schemeId}
          result={result}
          index={idx}
          onBecomeVisible={handleBecomeVisible}
        />
      ))}

      <section className="story-summary-section" aria-label="Room summary and next steps">
        <div className="story-summary-card">
          <p className="story-room-badge">Live @ Praxis</p>
          <h2 className="story-room-title">
            You are 1 of <span className="tabular-nums">{INR_FORMATTER.format(liveTotalCount)}</span>{' '}
            {liveTotalCount === 1 ? 'person' : 'people'} here
          </h2>
          <p className="story-room-sub">
            Look up at the hall projector to see how the whole room compares right now.
          </p>

          <a
            className="primary-cta story-explore-btn"
            href={MAIN_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Explore all 4,670 schemes on Subsidy360 →
          </a>

          <p className="story-disclaimer">{DISCLAIMER_TEXT}</p>
        </div>
      </section>
    </main>
  );
}
