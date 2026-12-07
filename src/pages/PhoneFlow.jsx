import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AREAS,
  HOME_TYPES,
  INCOME_BANDS,
  OCCUPATIONS,
  STATES_AND_UTS
} from '../shared/questions.js';
import ProgressBar from '../components/ProgressBar.jsx';
import SchemeIcon from '../components/SchemeIcon.jsx';
import PhoneResultStory from '../components/PhoneResultStory.jsx';
import { SCHEMES } from '../shared/schemes.js';

const STORAGE_KEY = 'subsidy360_praxis_submission_v1';
const TOTAL_STEPS = 8;

function readSavedSubmission(sessionCode) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.sessionCode === sessionCode && Array.isArray(parsed.results)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeSavedSubmission(payload) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function OptionButton({ selected, label, emoji, onSelect }) {
  return (
    <button
      type="button"
      className={`tap-option${selected ? ' is-selected' : ''}`}
      aria-pressed={selected}
      onClick={() => {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(12);
        }
        onSelect();
      }}
    >
      <span className="tap-option-content">
        {emoji && (
          <span className="tap-option-emoji" aria-hidden="true">
            {emoji}
          </span>
        )}
        <span className="tap-option-label">{label}</span>
      </span>
      <span className="tap-option-check" aria-hidden="true">
        ✓
      </span>
    </button>
  );
}

export default function PhoneFlow() {
  const [sessionState, setSessionState] = useState({
    loading: true,
    active: false,
    code: null,
    error: null
  });
  const [screen, setScreen] = useState('welcome'); // 'welcome' | 'questions' | 'submitting' | 'result'
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState('forward');
  const [stateFilter, setStateFilter] = useState('');
  const [form, setForm] = useState({
    state: '',
    area: '',
    occupation: '',
    incomeBand: '',
    cultivableLand: null,
    taxOrGovt: null,
    homeType: '',
    senior70Plus: null
  });
  const [submitError, setSubmitError] = useState(null);
  const [savedResult, setSavedResult] = useState(null);

  const touchStartRef = useRef(null);
  const advanceTimerRef = useRef(null);
  const submittingRef = useRef(false);

  const fetchCurrentSession = async () => {
    setSessionState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetch('/api/session/current');
      if (!res.ok) throw new Error('Unable to check live session.');
      const data = await res.json();
      setSessionState({
        loading: false,
        active: Boolean(data.active),
        code: data.code || null,
        error: null
      });
      if (data.active && data.code) {
        const existing = readSavedSubmission(data.code);
        if (existing) {
          setSavedResult(existing);
          setScreen('result');
        }
      }
    } catch {
      setSessionState({
        loading: false,
        active: false,
        code: null,
        error: 'Could not reach the poll server. Check your internet connection and retry.'
      });
    }
  };

  useEffect(() => {
    fetchCurrentSession();
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const filteredStates = useMemo(() => {
    const q = stateFilter.trim().toLowerCase();
    if (!q) return STATES_AND_UTS;
    return STATES_AND_UTS.filter((s) => s.toLowerCase().includes(q));
  }, [stateFilter]);

  const submitAnswers = async (finalForm) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setScreen('submitting');
    setSubmitError(null);
    try {
      const res = await fetch('/api/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionCode: sessionState.code,
          state: finalForm.state,
          area: finalForm.area,
          occupation: finalForm.occupation,
          incomeBand: finalForm.incomeBand,
          answers: {
            cultivableLand: finalForm.cultivableLand,
            taxOrGovt: finalForm.taxOrGovt,
            homeType: finalForm.homeType,
            senior70Plus: finalForm.senior70Plus
          }
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Submission failed. Please try again.');
      }

      const record = {
        sessionCode: json.sessionCode,
        results: json.results,
        totalCount: json.totalCount
      };
      writeSavedSubmission(record);
      setSavedResult(record);
      setScreen('result');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (err) {
      setSubmitError(err.message || 'Network error while saving your response.');
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSelectAndAdvance = (patch, currentStep) => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    const updated = { ...form, ...patch };
    setForm(updated);

    advanceTimerRef.current = setTimeout(() => {
      if (currentStep < TOTAL_STEPS) {
        setDirection('forward');
        setStep(currentStep + 1);
      } else {
        submitAnswers(updated);
      }
    }, 170);
  };

  const handleBack = () => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    if (step > 1) {
      setDirection('backward');
      setStep((s) => s - 1);
    } else {
      setScreen('welcome');
    }
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartRef.current.y);
    touchStartRef.current = null;
    if (dx > 55 && dy < 45) {
      handleBack();
    }
  };

  if (screen === 'result' && savedResult) {
    return (
      <PhoneResultStory
        results={savedResult.results}
        totalCount={savedResult.totalCount}
        sessionCode={savedResult.sessionCode}
      />
    );
  }

  if (sessionState.loading) {
    return (
      <main className="phone-shell phone-center">
        <div className="status-card">
          <h1>Subsidy360 Live @ Praxis</h1>
          <p className="muted-copy">Connecting to the hall session…</p>
        </div>
      </main>
    );
  }

  if (sessionState.error || !sessionState.active) {
    return (
      <main className="phone-shell phone-center">
        <div className="status-card">
          <p className="eyebrow">Subsidy360 Live @ Praxis</p>
          <h1>{sessionState.error ? 'Connection issue' : 'Session not open yet'}</h1>
          <p className="muted-copy">
            {sessionState.error ||
              'Waiting for the Praxis organisers to open the live poll. This only takes a moment.'}
          </p>
          <button type="button" className="primary-cta" onClick={fetchCurrentSession}>
            Check again
          </button>
        </div>
      </main>
    );
  }

  if (screen === 'submitting') {
    return (
      <main className="phone-shell phone-center">
        <div className="status-card">
          <h1>{submitError ? 'Could not submit' : 'Building your family story…'}</h1>
          <p className="muted-copy">
            {submitError || 'Matching your answers against the 4 central schemes.'}
          </p>
          {submitError && (
            <div className="retry-actions">
              <button type="button" className="primary-cta" onClick={() => submitAnswers(form)}>
                Tap to retry
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setSubmitError(null);
                  setScreen('questions');
                  setStep(TOTAL_STEPS);
                }}
              >
                Back to last question
              </button>
            </div>
          )}
        </div>
      </main>
    );
  }

  if (screen === 'welcome') {
    return (
      <main className="phone-shell welcome-page">
        <div className="ambient-orbs" aria-hidden="true">
          <span className="orb orb--1" />
          <span className="orb orb--2" />
          <span className="orb orb--3" />
          <span className="orb orb--4" />
        </div>

        <div className="welcome-card">
          <p className="eyebrow welcome-rise welcome-rise--1">Subsidy360 Live @ Praxis</p>
          <h1 className="welcome-title welcome-rise welcome-rise--2">One Family, Four Schemes</h1>

          <div className="welcome-icons welcome-rise welcome-rise--3" aria-hidden="true">
            {SCHEMES.map((s) => (
              <span
                key={s.id}
                className="welcome-icon-badge"
                style={{ color: s.colorText, backgroundColor: s.colorWash }}
              >
                <SchemeIcon schemeId={s.id} size={28} />
              </span>
            ))}
          </div>

          <p className="welcome-subhead welcome-rise welcome-rise--4">
            Find out in 30 seconds which central government schemes may help your family.
          </p>

          <ul className="privacy-list welcome-rise welcome-rise--4">
            <li>No sign-in</li>
            <li>No name or phone number</li>
            <li>8 quick taps</li>
          </ul>

          <button
            type="button"
            className="primary-cta cta-pulse welcome-rise welcome-rise--5"
            onClick={() => {
              setDirection('forward');
              setStep(1);
              setScreen('questions');
            }}
          >
            Start (30 seconds)
          </button>
        </div>
      </main>
    );
  }

  return (
    <main
      className="phone-shell question-page"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <header className="q-header">
        <button type="button" className="back-btn" onClick={handleBack}>
          ← Back
        </button>
        <span className="q-step-count tabular-nums">
          {step} of {TOTAL_STEPS}
        </span>
      </header>

      <ProgressBar value={step} max={TOTAL_STEPS} label="Question progress" />

      <div
        key={step}
        className={`q-stage ${direction === 'backward' ? 'slide-from-left' : 'slide-from-right'}`}
      >
        {step === 1 && (
          <section aria-labelledby="q-title-1">
            <h1 id="q-title-1" className="q-title">
              Which State or Union Territory is your family from?
            </h1>
            <div className="state-search-wrap">
              <label htmlFor="state-filter" className="visually-hidden">
                Filter state or union territory
              </label>
              <input
                id="state-filter"
                type="search"
                className="state-search-input"
                placeholder="Type to filter state or UT..."
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="state-list" role="group" aria-label="States and Union Territories">
              {filteredStates.map((st) => (
                <OptionButton
                  key={st}
                  label={st}
                  selected={form.state === st}
                  onSelect={() => handleSelectAndAdvance({ state: st }, 1)}
                />
              ))}
              {filteredStates.length === 0 && (
                <p className="muted-copy">No matching State or UT found. Clear filter to view all 36.</p>
              )}
            </div>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="q-title-2">
            <h1 id="q-title-2" className="q-title">
              Where does your family mainly live?
            </h1>
            <div className="option-stack">
              {AREAS.map((a) => (
                <OptionButton
                  key={a.id}
                  label={a.label}
                  selected={form.area === a.id}
                  onSelect={() => handleSelectAndAdvance({ area: a.id }, 2)}
                />
              ))}
            </div>
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="q-title-3">
            <h1 id="q-title-3" className="q-title">
              What is the main occupation of your family?
            </h1>
            <div className="option-stack">
              {OCCUPATIONS.map((occ) => (
                <OptionButton
                  key={occ.id}
                  label={occ.label}
                  emoji={occ.emoji}
                  selected={form.occupation === occ.id}
                  onSelect={() => handleSelectAndAdvance({ occupation: occ.id }, 3)}
                />
              ))}
            </div>
          </section>
        )}

        {step === 4 && (
          <section aria-labelledby="q-title-4">
            <h1 id="q-title-4" className="q-title">
              What is your family&apos;s approximate yearly income?
            </h1>
            <div className="option-stack">
              {INCOME_BANDS.map((band) => (
                <OptionButton
                  key={band.id}
                  label={band.label}
                  selected={form.incomeBand === band.id}
                  onSelect={() => handleSelectAndAdvance({ incomeBand: band.id }, 4)}
                />
              ))}
            </div>
          </section>
        )}

        {step === 5 && (
          <section aria-labelledby="q-title-5">
            <h1 id="q-title-5" className="q-title">
              Does your family own cultivable agricultural land?
            </h1>
            <div className="option-stack">
              <OptionButton
                label="Yes"
                selected={form.cultivableLand === true}
                onSelect={() => handleSelectAndAdvance({ cultivableLand: true }, 5)}
              />
              <OptionButton
                label="No"
                selected={form.cultivableLand === false}
                onSelect={() => handleSelectAndAdvance({ cultivableLand: false }, 5)}
              />
            </div>
          </section>
        )}

        {step === 6 && (
          <section aria-labelledby="q-title-6">
            <h1 id="q-title-6" className="q-title">
              Is anyone in your family an income-tax payer or regular government employee?
            </h1>
            <div className="option-stack">
              <OptionButton
                label="Yes"
                selected={form.taxOrGovt === true}
                onSelect={() => handleSelectAndAdvance({ taxOrGovt: true }, 6)}
              />
              <OptionButton
                label="No"
                selected={form.taxOrGovt === false}
                onSelect={() => handleSelectAndAdvance({ taxOrGovt: false }, 6)}
              />
            </div>
          </section>
        )}

        {step === 7 && (
          <section aria-labelledby="q-title-7">
            <h1 id="q-title-7" className="q-title">
              Which best describes your family&apos;s home?
            </h1>
            <div className="option-stack">
              {HOME_TYPES.map((home) => (
                <OptionButton
                  key={home.id}
                  label={home.label}
                  selected={form.homeType === home.id}
                  onSelect={() => handleSelectAndAdvance({ homeType: home.id }, 7)}
                />
              ))}
            </div>
          </section>
        )}

        {step === 8 && (
          <section aria-labelledby="q-title-8">
            <h1 id="q-title-8" className="q-title">
              Is anyone in your family aged 70 or above?
            </h1>
            <div className="option-stack">
              <OptionButton
                label="Yes"
                selected={form.senior70Plus === true}
                onSelect={() => handleSelectAndAdvance({ senior70Plus: true }, 8)}
              />
              <OptionButton
                label="No"
                selected={form.senior70Plus === false}
                onSelect={() => handleSelectAndAdvance({ senior70Plus: false }, 8)}
              />
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
