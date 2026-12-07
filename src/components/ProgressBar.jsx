/**
 * Smooth GPU-composited progress bar using scaleX (never animating width).
 */
export default function ProgressBar({ value, max, label = 'Progress' }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;

  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <div className="progress-fill" style={{ transform: `scaleX(${ratio})` }} />
    </div>
  );
}
