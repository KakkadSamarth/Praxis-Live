import { useEffect, useState } from 'react';

export default function AdminPage() {
  const [authState, setAuthState] = useState('checking'); // 'checking' | 'locked' | 'unlocked'
  const [pin, setPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [busy, setBusy] = useState(false);

  const [sessionCodeInput, setSessionCodeInput] = useState('PRAXIS26');
  const [sessionInfo, setSessionInfo] = useState({
    sessionCode: null,
    isActive: false,
    totalCount: 0
  });
  const [feedback, setFeedback] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const loadStatus = async () => {
    try {
      const res = await fetch('/api/admin/status');
      if (res.status === 401) {
        setAuthState('locked');
        return;
      }
      if (!res.ok) throw new Error('Unable to load status.');
      const data = await res.json();
      setSessionInfo({
        sessionCode: data.sessionCode,
        isActive: Boolean(data.isActive),
        totalCount: Number(data.totalCount) || 0
      });
      if (data.sessionCode) {
        setSessionCodeInput(data.sessionCode);
      }
      setAuthState('unlocked');
    } catch {
      setAuthState('locked');
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  // Poll live count gently every 4 seconds while dashboard is unlocked
  useEffect(() => {
    if (authState !== 'unlocked') return undefined;
    const timer = setInterval(loadStatus, 4000);
    return () => clearInterval(timer);
  }, [authState]);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Invalid PIN.');
      }
      setPin('');
      await loadStatus();
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStart = async (e) => {
    e.preventDefault();
    setBusy(true);
    setConfirmReset(false);
    try {
      const res = await fetch('/api/admin/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sessionCodeInput })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not start session.');
      setSessionInfo({
        sessionCode: data.code,
        isActive: true,
        totalCount: data.totalCount
      });
      showFeedback('ok', `Session ${data.code} is now live.`);
    } catch (err) {
      showFeedback('err', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStop = async () => {
    setBusy(true);
    setConfirmReset(false);
    try {
      const res = await fetch('/api/admin/session/stop', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not stop session.');
      setSessionInfo((prev) => ({ ...prev, isActive: false }));
      showFeedback('ok', 'Session paused.');
    } catch (err) {
      showFeedback('err', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/session/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sessionInfo.sessionCode })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not reset session.');
      setConfirmReset(false);
      setSessionInfo((prev) => ({ ...prev, totalCount: 0 }));
      showFeedback('ok', `Cleared ${data.deletedCount} response(s).`);
    } catch (err) {
      showFeedback('err', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthState('locked');
  };

  if (authState === 'checking') {
    return (
      <main className="admin-shell">
        <div className="admin-card">
          <h1>Subsidy360 Live — Organiser Admin</h1>
          <p className="muted-copy">Checking session…</p>
        </div>
      </main>
    );
  }

  if (authState === 'locked') {
    return (
      <main className="admin-shell">
        <div className="admin-card">
          <p className="eyebrow">Organisers Only</p>
          <h1 className="admin-title">Subsidy360 Live Admin</h1>
          <p className="muted-copy">
            Enter the event PIN configured in server environment variables.
          </p>

          <form onSubmit={handleLogin} className="admin-form">
            <label htmlFor="admin-pin" className="admin-label">
              Organiser PIN
            </label>
            <input
              id="admin-pin"
              type="password"
              className="admin-input"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoComplete="current-password"
              required
            />
            {loginError && (
              <p className="admin-alert admin-alert--err" role="alert">
                {loginError}
              </p>
            )}
            <button type="submit" className="primary-cta" disabled={busy}>
              {busy ? 'Checking…' : 'Unlock Admin'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <div className="admin-card">
        <div className="admin-topbar">
          <div>
            <p className="eyebrow">Organiser Dashboard</p>
            <h1 className="admin-title">Subsidy360 Live</h1>
          </div>
          <button type="button" className="admin-signout-btn" onClick={handleLogout}>
            Sign out
          </button>
        </div>

        <div className="admin-stats-box">
          <div>
            <span className="admin-stat-label">Current Session</span>
            <div className="admin-stat-value tabular-nums">
              {sessionInfo.sessionCode || 'None'}
              <span
                className={`admin-pill ${sessionInfo.isActive ? 'is-live' : 'is-stopped'}`}
              >
                {sessionInfo.isActive ? 'LIVE' : 'STOPPED'}
              </span>
            </div>
          </div>
          <div>
            <span className="admin-stat-label">Responses</span>
            <div className="admin-stat-value tabular-nums">{sessionInfo.totalCount}</div>
          </div>
        </div>

        {feedback && (
          <div
            className={`admin-alert ${feedback.type === 'ok' ? 'admin-alert--ok' : 'admin-alert--err'}`}
            role="status"
            aria-live="polite"
          >
            {feedback.type === 'ok' ? '✓ ' : ''}
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleStart} className="admin-section">
          <label htmlFor="session-code-input" className="admin-label">
            Session Code (e.g. PRAXIS26)
          </label>
          <div className="admin-row">
            <input
              id="session-code-input"
              type="text"
              className="admin-input"
              value={sessionCodeInput}
              onChange={(e) => setSessionCodeInput(e.target.value.toUpperCase())}
              maxLength={20}
              required
            />
            <button type="submit" className="primary-cta admin-start-btn" disabled={busy}>
              Start Session
            </button>
          </div>
        </form>

        <div className="admin-section admin-controls">
          <button
            type="button"
            className="secondary-btn"
            disabled={busy || !sessionInfo.isActive}
            onClick={handleStop}
          >
            Stop Session
          </button>

          {!confirmReset ? (
            <button
              type="button"
              className="danger-btn"
              disabled={busy || !sessionInfo.sessionCode}
              onClick={() => setConfirmReset(true)}
            >
              Reset Session Data
            </button>
          ) : (
            <div className="confirm-reset-box">
              <p className="confirm-reset-text">
                Delete all {sessionInfo.totalCount} responses in {sessionInfo.sessionCode}?
              </p>
              <div className="admin-row">
                <button type="button" className="danger-btn" disabled={busy} onClick={handleReset}>
                  Yes, Clear All
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={busy}
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="admin-section">
          <a
            className={`secondary-btn admin-export-link${!sessionInfo.sessionCode ? ' is-disabled' : ''}`}
            href={
              sessionInfo.sessionCode
                ? `/api/admin/export.csv?code=${encodeURIComponent(sessionInfo.sessionCode)}`
                : '#'
            }
            aria-disabled={!sessionInfo.sessionCode}
            onClick={(e) => {
              if (!sessionInfo.sessionCode) e.preventDefault();
            }}
          >
            Download Anonymised CSV
          </a>
        </div>
      </div>
    </main>
  );
}
