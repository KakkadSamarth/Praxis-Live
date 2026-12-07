const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Displays an integer counter where each digit column rolls smoothly vertically.
 */
export default function RollingCounter({ value }) {
  const formatted = Math.max(0, Number(value) || 0).toLocaleString('en-IN');

  return (
    <span className="rolling-counter tabular-nums" aria-label={formatted}>
      {formatted.split('').map((ch, idx) => {
        if (ch < '0' || ch > '9') {
          return (
            <span key={`sep-${idx}`} className="rolling-sep" aria-hidden="true">
              {ch}
            </span>
          );
        }
        const digit = Number(ch);
        return (
          <span key={`col-${formatted.length - idx}`} className="rolling-col" aria-hidden="true">
            <span
              className="rolling-stack"
              style={{ transform: `translateY(-${digit * 10}%)` }}
            >
              {DIGITS.map((d) => (
                <span key={d} className="rolling-digit">
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
