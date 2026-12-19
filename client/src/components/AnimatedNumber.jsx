import { useEffect, useState } from 'react';

/**
 * Smoothly animates an integer statistic from 0 to its target value.
 */
function AnimatedNumber({ value = 0, duration = 600, suffix = '' }) {
  const target = Number.isFinite(Number(value)) ? Math.max(0, Math.round(Number(value))) : 0;
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let frameId = null;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease-out cubic for a natural deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);

    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [target, duration]);

  return (
    <span>
      {displayValue}
      {suffix}
    </span>
  );
}

export default AnimatedNumber;
