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

function useAnimatedNumber(target, reducedMotion) {
  const [display, setDisplay] = useState(target);
  const displayRef = useRef(target);
  const rafRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) {
      displayRef.current = target;
      setDisplay(target);
      return undefined;
    }

    const startVal = displayRef.current;
    const diff = target - startVal;
    if (diff === 0) return undefined;

    const startTime = performance.now();
    const duration = 500;

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + diff * eased);
      displayRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, reducedMotion]);

  return display;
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

  const displayAmountLabel = result.amountLabel || scheme.amountLabel;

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
          {displayAmountLabel}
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
          {scheme.sourceUrl && (
            <a
              className="story-portal-link"
              href={scheme.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Official source ({new URL(scheme.sourceUrl).hostname}) →
            </a>
          )}
          {scheme.verified && scheme.checkedOn && (
            <p className="story-checked-date">Verified from official source on {scheme.checkedOn}</p>
          )}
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
  const [liveTotalCount, setLiveTotalCount] = useState(totalCount || 1);
  const progressBarRef = useRef(null);

  const qualifyingMap = useMemo(() => {
    const map = new Map();
    for (const r of results) {
      if (r.status === 'may_qualify') {
        const scheme = SCHEMES_BY_ID[r.schemeId];
        if (!scheme) continue;
        map.set(r.schemeId, {
          amountType: scheme.amountType,
          amountInr: r.amountInr ?? scheme.headlineAmountInr ?? 0
        });
      }
    }
    return map;
  }, [results]);

  const targets = useMemo(() => {
    const sumForIds = (ids) => {
      let yearly = 0;
      let oneTime = 0;
      let cover = 0;
      for (const id of ids) {
        const entry = qualifyingMap.get(id);
        if (!entry) continue;
        if (entry.amountType === 'yearly') yearly += entry.amountInr;
        else if (entry.amountType === 'one_time') oneTime += entry.amountInr;
        else if (entry.amountType === 'cover') cover += entry.amountInr;
      }
      return { yearly, oneTime, cover };
    };

    const full = sumForIds(qualifyingMap.keys());
    const current = reducedMotion ? full : sumForIds(seenQualifying);
    return { full, current };
  }, [reducedMotion, seenQualifying, qualifyingMap]);

  const displayYearly = useAnimatedNumber(targets.current.yearly, reducedMotion);
  const displayOneTime = useAnimatedNumber(targets.current.oneTime, reducedMotion);
  const displayCover = useAnimatedNumber(targets.current.cover, reducedMotion);

  const hasAnyQualifying =
    targets.full.yearly > 0 || targets.full.oneTime > 0 || targets.full.cover > 0;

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
          <div className="story-total-row">
            <span className="story-header-kicker">Possible support</span>
            <span className="story-total-tag">
              {hasAnyQualifying ? 'Cash & cover kept separate' : 'Scroll to check portals'}
            </span>
          </div>

          <div className="story-support-grid" aria-label="Possible support breakdown">
            <div className="story-support-item">
              <span className="story-support-label">Per year</span>
              <span className="story-support-val tabular-nums">
                ₹{INR_FORMATTER.format(displayYearly)}
              </span>
            </div>
            <div className="story-support-item">
              <span className="story-support-label">One-time</span>
              <span className="story-support-val tabular-nums">
                {displayOneTime > 0 ? 'Up to ' : ''}₹{INR_FORMATTER.format(displayOneTime)}
              </span>
            </div>
            <div className="story-support-item story-support-item--cover">
              <span className="story-support-label">Cover (not cash)</span>
              <span className="story-support-val tabular-nums">
                {displayCover > 0 ? 'Up to ' : ''}₹{INR_FORMATTER.format(displayCover)}/yr
              </span>
            </div>
          </div>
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
