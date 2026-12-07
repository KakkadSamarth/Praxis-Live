import { useEffect, useRef, useState } from 'react';

/**
 * Tracks when an element enters the viewport using IntersectionObserver.
 * Supports one-shot reveals (triggerOnce: true) or continuous active tracking.
 */
export function useInView({ threshold = 0.35, triggerOnce = false, rootMargin = '0px' } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            if (triggerOnce) {
              observer.unobserve(node);
            }
          } else if (!triggerOnce) {
            setInView(false);
          }
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, triggerOnce, rootMargin]);

  return [ref, inView];
}
