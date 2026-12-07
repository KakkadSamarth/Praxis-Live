import { useEffect, useRef, useState } from 'react';

const MILESTONES = [50, 100, 200, 500];
const COLORS = ['#FF8A00', '#FF3B7F', '#10E58B', '#7C5CFF', '#F8FAFC'];

/**
 * Fires a lightweight canvas confetti burst when totalCount crosses room milestones.
 * Shows a calm static badge under prefers-reduced-motion: reduce.
 */
export default function ConfettiBurst({ totalCount, sessionCode }) {
  const canvasRef = useRef(null);
  const celebratedRef = useRef(new Set());
  const lastSessionRef = useRef(sessionCode);
  const [milestoneBanner, setMilestoneBanner] = useState(null);

  // Reset milestones when session changes or resets to 0
  useEffect(() => {
    if (lastSessionRef.current !== sessionCode || totalCount === 0) {
      celebratedRef.current = new Set();
      lastSessionRef.current = sessionCode;
      setMilestoneBanner(null);
    }
  }, [sessionCode, totalCount]);

  useEffect(() => {
    const hit = MILESTONES.find(
      (m) => totalCount >= m && !celebratedRef.current.has(m)
    );
    if (!hit) return undefined;

    // Mark all milestones <= totalCount as seen so initial load at 150 doesn't fire 50+100 later
    for (const m of MILESTONES) {
      if (totalCount >= m) celebratedRef.current.add(m);
    }

    // Only celebrate live arrivals (avoid blasting on initial snapshot if already way past milestone)
    setMilestoneBanner(`🎉 Milestone reached: ${hit} responses!`);
    const hideTimer = setTimeout(() => setMilestoneBanner(null), 3500);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !canvasRef.current) {
      return () => clearTimeout(hideTimer);
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => clearTimeout(hideTimer);

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = Array.from({ length: 90 }, (_, i) => {
      const fromLeft = i % 2 === 0;
      return {
        x: fromLeft ? 20 : canvas.width - 20,
        y: canvas.height * 0.65,
        vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 9),
        vy: -(8 + Math.random() * 10),
        size: 7 + Math.random() * 6,
        color: COLORS[i % COLORS.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25
      };
    });

    let rafId = null;
    const startedAt = performance.now();

    const tick = (now) => {
      const elapsed = now - startedAt;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.rot += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, 1 - elapsed / 2800);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }

      if (elapsed < 2800) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      clearTimeout(hideTimer);
      if (rafId) cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [totalCount]);

  return (
    <>
      <canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />
      {milestoneBanner && (
        <div className="milestone-toast" role="status" aria-live="polite">
          {milestoneBanner}
        </div>
      )}
    </>
  );
}
